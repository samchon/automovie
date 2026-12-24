import type {
  IAutoMovieQuantity,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";
import type { AutoMovieKinematicsPoseSolve } from "@automovie/kinematics";

/** A second whose pose was solved. */
export interface ISolvedKnot {
  /** The second. */
  readonly second: number;

  /** Every body that exists then, with its rates. */
  readonly pose: IAutoMovieResolvedPose;

  /** The same places with the rates before the second. Absent, those of `pose` serve both sides. */
  readonly before?: IAutoMovieResolvedPose;

  /** What was solved together, in the order of `parts`. */
  readonly asked: readonly IAutoMovieResolvedPart[];

  /** What each part that was solved there answered. */
  readonly parts: readonly AutoMovieKinematicsPoseSolve.ISolved[];

  /** Where a small change of what is asked may turn the pose into another one. */
  readonly unsteady: readonly ISolvedKnot.IUnsteady[];
}
export namespace ISolvedKnot {
  /** A part whose pose is not firm. */
  export interface IUnsteady {
    /** Number of the statement that has moved it farthest. */
    readonly statement: number;

    /** How far the movement was from that statement before the solve. */
    readonly moved: IAutoMovieQuantity;

    /** How firm the pose is, below one half. */
    readonly firm: number;
  }
}
