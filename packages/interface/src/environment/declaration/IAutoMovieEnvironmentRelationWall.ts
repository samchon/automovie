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
   * Whether `along` places the box together with the floor that the piece keeps
   * free, so that a free space wider than the box still ends at the wall's end.
   * Absent, it places the box alone.
   */
  withClear?: boolean;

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
