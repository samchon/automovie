import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";

/** A solved second of a lift. */
export interface ILiftedKnot {
  readonly knot: ISolvedKnot;

  /** The pose of the movement without the lift. */
  readonly below: IAutoMovieResolvedPose;
}
