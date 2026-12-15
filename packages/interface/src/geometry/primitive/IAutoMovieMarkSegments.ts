/**
 * Unconnected pieces of line, such as the edges of a mesh or the bones of a
 * skeleton.
 */
export interface IAutoMovieMarkSegments {
  /** Flat xyz in metres, two triples per piece: its start, then its end. */
  points: number[];

  /** Discriminant. */
  type: "segments";
}
