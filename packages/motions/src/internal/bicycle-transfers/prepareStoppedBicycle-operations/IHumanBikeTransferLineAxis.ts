import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An axis of the frame and where the stopped frame turns it.
 */
export interface IHumanBikeTransferLineAxis {
  axis: IAutoMovieVector3;
  stopped: IAutoMovieVector3;
}
