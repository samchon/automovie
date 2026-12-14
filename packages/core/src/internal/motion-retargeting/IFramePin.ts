import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One pin of a frame: the effector's place and where it stays.
 */
export interface IFramePin {
  place: number;
  target: IAutoMovieVector3;
}
