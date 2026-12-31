import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Both tangents of an end ring over an interval of phase that no knot divides, in the link.
 *
 * Each row holds Bernstein controls in the interval's own parameter. The cross product of
 * `ring` and `station`, in that order, points out of the surface.
 */
export interface ILoftTangents {
  /** Quadratic controls of the direction around the ring, turned so that the normal points out. */
  readonly ring: readonly IAutoMovieVector3[];

  /** Cubic controls of the derivative over the stations. */
  readonly station: readonly IAutoMovieVector3[];

  /** Distance by which the station derivative may lie beside its controls. */
  readonly radius: number;
}
