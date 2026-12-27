import type { ILean } from "./ILean";
import type { ILeanJump } from "./ILeanJump";

/** The lean that balances weight and turning, with the places at which nothing balances them. */
export interface IBalancedLean extends ILean {
  /**
   * Where the bend of the way jumps, and the lean with it, or how fast the bend changes, and the rate
   * of the lean with it. In rising order.
   */
  readonly jumps: readonly ILeanJump[];

  /** Degrees below which a jump of the lean is none, and by which one of its rate may move it. */
  readonly strays: number;

  /** The first second at which the way runs along its up direction, or `null`. */
  readonly upward: number | null;
}
