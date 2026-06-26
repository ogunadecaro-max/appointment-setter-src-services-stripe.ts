import Stripe from "stripe";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

export const stripe = new Stripe(env.STRIPE_SECRET_KEY);

export async function createCheckoutLink(leadId: string, businessName: string) {
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: env.STRIPE_PRICE_ID, quantity: 1 }],
    success_url: env.STRIPE_SUCCESS_URL,
    cancel_url: env.STRIPE_CANCEL_URL,
    client_reference_id: leadId, // ties the Stripe session back to our lead
    metadata: { leadId, businessName },
  });

  if (!session.url) {
    throw new Error("Stripe did not return a checkout URL");
  }

  return { url: session.url, sessionId: session.id };
}

// Verifies the webhook signature so we only trust events that actually
// came from Stripe, not anyone who finds the webhook URL.
export function constructStripeEvent(rawBody: Buffer, signature: string) {
  return stripe.webhooks.constructEvent(
    rawBody,
    signature,
    env.STRIPE_WEBHOOK_SECRET
  );
}

export function logStripeConfigWarning() {
  if (!env.STRIPE_PRICE_ID.startsWith("price_")) {
    logger.warn(
      "STRIPE_PRICE_ID doesn't look like a Price ID (price_...). Checkout will fail."
    );
  }
}
