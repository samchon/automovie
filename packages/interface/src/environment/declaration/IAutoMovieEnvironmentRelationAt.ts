import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** The piece's origin at a point of the room. */
export interface IAutoMovieEnvironmentRelationAt {
  /** Discriminator. */
  type: "at";

  /** The point in the room's frame. */
  at: IAutoMovieEnvironmentPlanPoint;

  /** Turn about `+Y`, degrees: 0 faces `+Z`, 90 faces `+X`; 0 when absent. */
  heading?: number;

  /**
   * Height of the model's lowest point above the floor, metres. Absent, it stands
   * on the floor, or keeps the height its own frame gives it above that.
   *
   * @minimum 0
   */
  elevation?: number;

  /**
   * The field in which an author stated this point, such as `overrides.coffee`. A
   * finding on where the piece stands then names it as its axis, with `.x` or `.z`
   * for one coordinate, and its path still names this relation. Absent, the axis
   * is the path.
   */
  axis?: string;
}
