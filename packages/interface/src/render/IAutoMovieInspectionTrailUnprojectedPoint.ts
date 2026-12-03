/** A point without usable image coordinates. */
export interface IAutoMovieInspectionTrailUnprojectedPoint {
  /** Behind the camera, or on a projection with no finite image point. */
  readonly status: "behind" | "unprojectable";
}
