import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A lock of the second bearer: its borne region's world point and its palm's
 * place.
 */
export interface IPlacedSeat {
  placed: IAutoMovieVector3;
  point: IAutoMovieVector3;
}
