import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";

/**
 * Cartesian readings of a prepared native section in its two-dimensional chart.
 *
 * A section prepares its conic quarters or its declared G1 chain at a fixed
 * station, then reads points at polar phases. Chart positions use millimetres
 * and phase uses radians. Every successful read owns a fresh vector.
 *
 * Native preparation and each reader report numerical refusals.
 */
export namespace IAutoMovieLoftSectionNative {
  /** Read one phase of prepared local geometry in radians. */
  export type Reader<T> = (
    phi: number,
  ) => IAutoMovieResult<T, IAutoMovieGeometryError, null>;
}
