import type { IAutoMovieEnvironmentSpan } from "./IAutoMovieEnvironmentSpan";

/** The back of the piece's box against a wall, its front into the room. */
export interface IAutoMovieEnvironmentRelationWall {
  /** Discriminator. */
  type: "wall";

  /**
   * The edge of the room: `-x`, `+x`, `-z` or `+z` of a rectangle, the number of
   * the edge of a polygon.
   */
  wall: string;

  /**
   * Where the box lies between the wall's ends, from left to right for a person
   * who faces the wall; in the middle when absent.
   */
  along?: IAutoMovieEnvironmentSpan;

  /**
   * Distance between the wall and the box, metres; 0 when absent.
   *
   * @minimum 0
   */
  gap?: number;

  /**
   * Height of the model's origin above the floor, metres; 0 when absent. A piece
   * hung on the wall states it, or has it in its model.
   */
  elevation?: number;
}
