import type { IAutoMovieResolvedPart, IAutoMovieResolvedPose } from "@automovie/interface";
import type { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

/** A second whose pose was solved. */
export interface ISolvedKnot {
  /** The second. */
  readonly second: number;

  /** Every body that exists then, with its rates. */
  readonly pose: IAutoMovieResolvedPose;

  /** What was solved together, in the order of `parts`. */
  readonly asked: readonly IAutoMovieResolvedPart[];

  /** What each part that was solved there answered. */
  readonly parts: readonly AutoMovieKinematicsPoseSolve.ISolved[];
}
