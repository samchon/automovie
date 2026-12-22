import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Closed sketches in space and the two points that close their loft. */
export interface ILoftSolidSketch {
  /** Sketches from start to end, all with one even number of points. */
  readonly rows: readonly (readonly AutoMovieVector3Tuple[])[];
  /** Points at which every sketch turns sharply. The curve is smooth elsewhere. */
  readonly corners?: readonly number[];
  readonly start: AutoMovieVector3Tuple;
  readonly end: AutoMovieVector3Tuple;
  /** Edge length of the finest mesh cells this part asks for. */
  readonly detail: number;
}
