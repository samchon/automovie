import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Both radii of curvature of a surface at its nearest place.
 *
 * Turning the outward normal by an angle about one direction moves the supporting place by that angle times the
 * radius across it. A radius is 0 at a sharp corner or across a sharp edge, and `Infinity` along an edge
 * and over a flat part. Where several separate corners touch they are those of one of them.
 */
export interface ISurfaceGapBend {
  /** World unit direction in the plane of touch. Along it lies {@link along}, and square to it {@link across}. */
  readonly axis: IAutoMovieVector3;
  /** Metres. */
  readonly along: number;
  /** Metres. */
  readonly across: number;
  /** Metres by which a finite radius may be off. */
  readonly error: number;
}
