import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One wall's end at a junction: the point, and the wall's direction away from
 * it in plan.
 */
export interface IBuildingWallEnd {
  wall: number;
  side: "from" | "to";
  point: IAutoMovieVector3;
  along: IAutoMovieVector3;
}
