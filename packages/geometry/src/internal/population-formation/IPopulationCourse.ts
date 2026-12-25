import type { IAutoMovieVector3 } from "@automovie/interface";

/** A course that members stand along, read by the distance from its start. */
export interface IPopulationCourse {
  /** Its length, metres; 0 for a single point. */
  length: number;

  /** Whether its end is its start. */
  closed: boolean;

  /** The point at a distance, and the unit direction there in plan, zero without one. */
  at(distance: number): {
    position: IAutoMovieVector3;
    direction: { x: number; z: number };
  };
}
