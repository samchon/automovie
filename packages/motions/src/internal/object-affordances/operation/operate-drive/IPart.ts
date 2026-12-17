import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The operated surface and its full contact frame on the same stroke. */
export interface IPart extends IAutoMovieMotionHumanOperateDrive.IPart {
  /** A round handle admits a constant roll about its moving local X axis. */
  around?(degrees: number): IAutoMovieMotionHumanOperateDrive.IPart;
  frame(
    ratio: number,
    t?: number,
  ): IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, IAutoMovieRigidTransform | null>;
}
