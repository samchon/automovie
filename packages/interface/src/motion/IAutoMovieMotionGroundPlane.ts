/** A horizontal support independent of any environment. */
export interface IAutoMovieMotionGroundPlane {
  /** World Y coordinate in metres. */
  readonly height: number;
  readonly type: "plane";
}
