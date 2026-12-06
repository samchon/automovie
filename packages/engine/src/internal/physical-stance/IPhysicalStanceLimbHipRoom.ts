import type { IAutoMovieVector3 } from "@automovie/interface";

/** One world hip axis and the room its foot's force leaves it, in N m. */
export interface IPhysicalStanceLimbHipRoom {
  axis: IAutoMovieVector3;
  room: number;
}
