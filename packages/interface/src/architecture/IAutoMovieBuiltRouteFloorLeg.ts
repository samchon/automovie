import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A stretch across one walkable surface. */
export interface IAutoMovieBuiltRouteFloorLeg {
  /** Selects a floor stretch. */
  type: "floor";

  /** The logical space crossed. */
  space: string;

  /** The walkable surface id walked on. */
  surface: string;

  /** World waypoints of the stretch, its two ends included. */
  waypoints: IAutoMovieVector3[];
}
