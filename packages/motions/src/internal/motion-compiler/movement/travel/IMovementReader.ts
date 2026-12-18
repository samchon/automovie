import type { MovementReach } from "./MovementReach";

/** One joint over the whole film. */
export interface IMovementReader {
  /** Its value at a film second: that of the last move begun, or of its first. */
  readonly at: (t: number) => number;

  /** The values it passes through between two film seconds. */
  readonly reach: MovementReach;
}
