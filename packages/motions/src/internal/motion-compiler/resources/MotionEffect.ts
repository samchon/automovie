/** Ordered observations made when an operation is reached. */
export type MotionEffect =
  | "live-read"
  | "validation"
  | "event"
  | "composition"
  | "call"
  | "choice"
  | "iteration"
  | "outcome";
