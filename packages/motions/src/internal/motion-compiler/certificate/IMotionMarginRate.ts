import type { IMotionMarginBase } from "./IMotionMarginBase";

/** A margin whose change is bounded by its speed. */
export interface IMotionMarginRate<State> extends IMotionMarginBase<State> {
  type: "rate";

  /**
   * The margin's greatest rate of change over a closed span, per second and
   * never below the true one. A shorter span never has a greater bound.
   * Infinity states that none is known.
   */
  rate: (start: number, end: number) => number;
}
