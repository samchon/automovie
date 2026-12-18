import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import type { IMotionTermBase } from "./IMotionTermBase";

/**
 * Prescribed tracks the other terms start from. Nothing solves them.
 *
 * TrajOpt's `InitInfo` with `GIVEN_TRAJ`.
 */
export interface IMotionGivenTerm<
  Instant extends string = string,
> extends IMotionTermBase<Instant> {
  /** Discriminator. */
  readonly type: "given";

  /** The tracks, later ones over earlier ones. */
  readonly tracks: readonly IAutoMovieMotionHumanPreparedTrack[];
}
