import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One piece of the arc-length table: its segment's reader, the distance it
 * starts at and spans, and the segment's u it starts at and rises by.
 */
export interface IPiece {
  point: (u: number) => IAutoMovieVector3;
  start: number;
  span: number;
  from: number;
  rise: number;
}
