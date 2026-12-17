/**
 * Against the same wall as another piece, following it from left to right for a
 * person who faces the wall.
 */
export interface IAutoMovieEnvironmentRelationNext {
  /** Discriminator. */
  type: "next";

  /** Id of the piece before it, which a `wall` or `next` relation places. */
  piece: string;

  /** Distance between the two boxes along the wall, metres; 0 when absent. */
  gap?: number;

  /**
   * Height of the model's origin above the floor, metres; 0 when absent.
   */
  elevation?: number;
}
