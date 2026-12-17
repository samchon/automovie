import { QUADRUPED_TAIL_LOG_DECREMENT } from "./QUADRUPED_TAIL_LOG_DECREMENT";

/**
 * The tail's damping ratio as it follows through, the decrement's
 * `ζ = Λ / sqrt(4 π² + Λ²)`, about 0.23: the swing past its carriage after a
 * halt keeps about a quarter of its size from one peak to the next.
 */
export const QUADRUPED_TAIL_DAMPING: number =
  QUADRUPED_TAIL_LOG_DECREMENT /
    Math.hypot(2 * Math.PI, QUADRUPED_TAIL_LOG_DECREMENT);
