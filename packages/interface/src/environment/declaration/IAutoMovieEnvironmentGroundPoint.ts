import type { IAutoMovieEnvironmentPlanPoint } from "./IAutoMovieEnvironmentPlanPoint";

/** A named point of the finished ground, as a place for another entry. */
export interface IAutoMovieEnvironmentGroundPoint {
  /** Id, unique among the terrain's pads, paths, waters and points. */
  id: string;

  /** Where it lies on the terrain's plan. */
  at: IAutoMovieEnvironmentPlanPoint;

  /** Turn about `+Y`, degrees; 0 when absent. */
  heading?: number;
}
