import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Forward stereographic shoulder-elbow-wrist swivel reading.
 */
export interface IStereographicSwivelForward {
  /** Signed swivel angle in radians, in `[-pi, pi]`. */
  readonly psiRadians: number;

  /** Zero-swivel reference unit vector perpendicular to the shoulder-wrist axis. */
  readonly ex: IAutoMovieVector3;

  /** Unit elbow pole direction perpendicular to the shoulder-wrist axis. */
  readonly ce: IAutoMovieVector3;
}
