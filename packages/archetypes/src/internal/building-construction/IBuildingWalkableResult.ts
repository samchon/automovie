import type { IAutoMovieProfilePoint } from "@automovie/interface";

/**
 * A room's walking support: its rings inside the walls and an interior anchor.
 */
export interface IBuildingWalkableResult {
  rings: IAutoMovieProfilePoint[][];
  anchor: IAutoMovieProfilePoint;
}
