import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { StatedTieMember } from "./StatedTieMember";

/** A stated tie as a rig would have it, whose coordinates are the members in their order. */
export interface IStatedTie {
  /** What it ties. */
  readonly members: readonly StatedTieMember[];

  /** A rig without a body. Its one coupling is the tie, with the number of a member for each coordinate. */
  readonly rig: IAutoMovieResolvedRig;

  /** Greatest difference of two values of each member that are one. */
  readonly near: Float64Array;

  /** Greatest way of each member past a bound that counts as none. */
  readonly past: Float64Array;

  /** Whether it remembers something from one instant to the next. */
  readonly changes: boolean;
}
