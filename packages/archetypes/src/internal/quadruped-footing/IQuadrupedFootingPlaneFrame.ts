import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** An authored footing plane's upward unit normal and the frame it is level in. */
export interface IQuadrupedFootingPlaneFrame {
  /** The plane's upward unit normal, world. */
  normal: IAutoMovieVector3;

  /**
   * World to the plane's own space: its origin at zero and its normal up, so a
   * point's height there is its signed distance from the plane.
   */
  frame: IAutoMovieTransform;
}
