import type { AutoMovieVector2Tuple } from "@automovie/interface";

/*
 * One boundary occurrence; the same original ID can occur on another sheet.
 */
export interface ITriangulateSolidBoundaryCorner {
  /*
   * Original shared vertex ID.
   */
  id: number;
  /*
   * Explicit phase-cover image.
   */
  lift: number;
  /*
   * Coordinate of that occurrence.
   */
  point: Readonly<AutoMovieVector2Tuple>;
  /*
   * Original declared chart before its cover lift.
   */
  original: Readonly<AutoMovieVector2Tuple>;
}
