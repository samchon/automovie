import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** The piece's origin at a point of the room. */
export interface IAutoMovieEnvironmentRelationAt {
  /** Discriminator. */
  type: "at";

  /** The point in the room's frame. */
  at: IAutoMovieEnvironmentPlanPoint;

  /** Turn about `+Y`, degrees: 0 faces `+Z`, 90 faces `+X`; 0 when absent. */
  heading?: number;

  /** Height of the model's origin above the floor, metres; 0 when absent. */
  elevation?: number;
}
