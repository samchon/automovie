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
   * Height of the model's lowest point above the floor, metres. Absent, it stands
   * on the floor, or keeps the height its own frame gives it above that, as a
   * piece drawn at its mounting height does.
   *
   * @minimum 0
   */
  elevation?: number;
}
