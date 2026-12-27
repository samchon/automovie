import type {
  IAutoMovieResolvedOrder,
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

  /** Clearance restarts that require a solved source, never a sample of the movement. */
  readonly openings?: readonly { readonly moment: number; readonly solved: boolean }[];

  /** What was solved together, in the order of `parts`. */
  readonly asked: readonly IAutoMovieResolvedPart[];

  /** What each part that was solved there answered. */
  readonly parts: readonly AutoMovieKinematicsPoseSolve.ISolved[];

  /** Support inequalities checked on the final pose of independent limbs. */
  readonly supported?: readonly AutoMovieKinematicsPoseSolve.IMassPlace[];

  /** Bodies that a relation placed whole there, so that no part of `asked` has them. Absent for none. */
  readonly carried?: IAutoMovieResolvedOrder["carried"];

  /** Statements whose places the rates of `pose` let go. Absent for none. */
  readonly yields?: Int32Array;
}
