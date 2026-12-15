import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A world point reached from the displayed release at a fixed elevation. */
export interface IAutoMovieMotionPropLaunchAimAngle {
  /** The variant. */
  readonly type: "angle";

  /** Nominal world metres before impact. A sphere aims its centre. */
  readonly point: IAutoMovieVector3;

  /** Degrees above the horizontal. */
  readonly elevation: number;

  /** The drawn world point, used when the same elevation still reaches it. */
  readonly scattered?: IAutoMovieVector3;
}
