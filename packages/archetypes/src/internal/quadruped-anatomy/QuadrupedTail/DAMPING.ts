import { LOG_DECREMENT } from "./LOG_DECREMENT";

/**
 * The tail's damping ratio as it follows through, the decrement's
 * `ζ = Λ / sqrt(4 π² + Λ²)`, about 0.23: the swing past its carriage after a
 * halt keeps about a quarter of its size from one peak to the next.
 */
export const DAMPING: number =
  LOG_DECREMENT / Math.hypot(2 * Math.PI, LOG_DECREMENT);
