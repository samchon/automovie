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
   * Height of the model's lowest point above the floor, metres. Absent, it stands
   * on the floor, or keeps the height its own frame gives it above that.
   *
   * @minimum 0
   */
  elevation?: number;
}
