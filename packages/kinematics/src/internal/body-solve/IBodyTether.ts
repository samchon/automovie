import type { IWearTie } from "../human-dressing/IWearTie";

/** A tie between two bodies of one solve, or two parts of one body. */
export interface IBodyTether extends IWearTie {
  /** The actors at its two ends. */
  readonly ends: readonly [from: number, to: number];
}
