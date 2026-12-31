import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IFrameRates } from "./IFrameRates";

/** A line that lays a frame onto a surface, at the begin of a part, with what bounds it over the part. */
export interface ILandingBegin {
  /** Where the line starts. */
  readonly start: IAutoMovieRigidTransform;

  /** Bounds of the frame at the start of the line. */
  readonly from: IFrameRates;

  /** Unit direction in world axes, which stands. */
  readonly along: IAutoMovieVector3;

  /** Metres by which the start may have sunk in and still stand on the surface. */
  readonly sunk: number;

  /** Where the line ends. */
  readonly met: IAutoMovieVector3;

  /** The outward unit normal there. */
  readonly normal: IAutoMovieVector3;

  /** Length of the part. */
  readonly seconds: number;
}
