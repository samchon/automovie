import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One component of a speed that depends on the motion of two surfaces.
 *
 * Along {@link axis} it is `linear · v + angular · ω`, where `v` is the velocity of the material of B at
 * `pointB` seen from the frame of A, metres a second, and `ω` the angular velocity of B seen
 * from it, radians a second.
 */
export interface ISurfaceGapDriftRow {
  /** World unit direction in the plane of touch. */
  readonly axis: IAutoMovieVector3;
  readonly linear: IAutoMovieVector3;
  /** Metres. */
  readonly angular: IAutoMovieVector3;
}
