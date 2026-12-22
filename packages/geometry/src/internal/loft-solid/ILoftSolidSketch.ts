import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Closed sketches in space and the two points that close their loft.
 *
 * Without the two points the last sketch runs on into the first, and the loft is
 * a ring.
 */
export interface ILoftSolidSketch {
  /** Sketches in order, all with one even number of points. */
  readonly rows: readonly (readonly AutoMovieVector3Tuple[])[];
  /** Points at which every sketch turns sharply. The curve is smooth elsewhere. */
  readonly corners?: readonly number[];
  /**
   * How far each sketch point counts where parts merge, from 0 to 1. Points that
   * run on inside a neighbour count nothing. All points count fully without it.
   */
  readonly trust?: readonly (readonly number[])[];
  readonly start?: AutoMovieVector3Tuple;
  readonly end?: AutoMovieVector3Tuple;
  /** Edge length of the finest mesh cells this part asks for. */
  readonly detail: number;
}
