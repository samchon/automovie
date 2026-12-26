import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";

/** A second whose pose was solved. */
export interface ISolvedKnot {
  /** The second. */
  readonly second: number;

  /** Every body that exists then, with its rates. */
  readonly pose: IAutoMovieResolvedPose;

  /** The same places with the rates before the second. Absent, those of `pose` serve both sides. */
  readonly before?: IAutoMovieResolvedPose;

  /** Earlier poses read by a target, restricted to the bodies its answers depend on. */
  readonly kept?: readonly AutoMovieKinematicsPoseSolve.IKept[];

  /** What was solved together, in the order of `parts`. */
  readonly asked: readonly IAutoMovieResolvedPart[];

  /** What each part that was solved there answered. */
  readonly parts: readonly AutoMovieKinematicsPoseSolve.ISolved[];
}
