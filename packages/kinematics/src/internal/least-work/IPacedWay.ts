import type { ICurveKnot } from "./ICurveKnot";

/** The movement of one base before its end is looked at. */
export interface IPacedWay {
  /** Its knots, rising. A single one is a value that is kept. */
  readonly knots: readonly ICurveKnot[];

  /** Seconds of the last piece of its movement, or `null` when it has none. */
  readonly last: number | null;
}
