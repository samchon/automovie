import { IAutoMovieMotion } from "@automovie/interface";

/** A motion and its position in the authored motion list. */
export interface IActorAtMotion {
  motion: IAutoMovieMotion;
  index: number;
}
