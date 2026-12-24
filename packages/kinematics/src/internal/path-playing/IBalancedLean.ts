import type { ILean } from "./ILean";
import type { ILeanJump } from "./ILeanJump";

/** The lean that balances weight and turning, with the places at which nothing balances them. */
export interface IBalancedLean extends ILean {
  /** Where the bend of the way jumps, and the lean with it, in rising order. */
  readonly jumps: readonly ILeanJump[];

  /** The first second at which the way runs along its up direction, or `null`. */
  readonly upward: number | null;
}
