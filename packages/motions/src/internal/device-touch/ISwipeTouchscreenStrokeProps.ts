import type { IAutoMovieVector3 } from "@automovie/interface";

/** World positions and film clock inputs for a complete swipe. */
export interface ISwipeTouchscreenStrokeProps {
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
  rest: IAutoMovieVector3;
  duration: number;
  start: number;
  tempo: number;
}
