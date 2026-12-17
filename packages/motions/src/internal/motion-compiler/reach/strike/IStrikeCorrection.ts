import type {
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The displacement that late corrections add to a committed strike. */
export interface IStrikeCorrection {
  /** The summed displacement at a second of the motion, world metres. */
  at(t: number): IAutoMovieVector3;

  /** The committed wrist path with the displacement added to its polynomials. */
  add(
    curve: IAutoMovieMotionHumanPreparedCurve,
  ): IAutoMovieMotionHumanPreparedCurve;
}
