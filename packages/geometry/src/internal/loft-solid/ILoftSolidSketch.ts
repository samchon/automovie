import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Closed sketches in space and the two points that close their loft.
 *
 * Without the two points the last sketch runs on into the first, and the loft is
 * a ring.
 */
export interface ILoftSolidSketch {
  /** Sketches in order, all with one number of points. */
  readonly rows: readonly (readonly AutoMovieVector3Tuple[])[];
  /** Place of each sketch, rising, on a scale that the part has at all of its sizes, such as its joints. Without it the sketches count. */
  readonly places?: readonly number[];
  /** Points at which every sketch turns sharply. The curve is smooth elsewhere. */
  readonly corners?: readonly number[];
  /**
   * Sketches at which the loft turns sharply along its length, counted from 0, and the points
   * round them whose line does so. The lines through the other points stay smooth, and the
   * skin between passes from one to the other.
   */
  readonly turns?: readonly {
    readonly row: number;
    readonly points: readonly number[];
    /** Stable name distinguishing different features at the same chart address. */
    readonly landmark?: string;
  }[];
  readonly start?: AutoMovieVector3Tuple;
  readonly end?: AutoMovieVector3Tuple;
  /** Edge length of the finest mesh cells this part asks for. */
  readonly detail: number;
}
