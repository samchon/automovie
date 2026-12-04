import type {
  IAutoMovieMotionClock,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Contact boundaries in local seconds and a continuous world-space stroke. */
export interface ISwipeTouchscreenStroke {
  clock: IAutoMovieMotionClock;
  touchIn: number;
  touchOut: number;
  point(ratio: number): IAutoMovieVector3;
}
