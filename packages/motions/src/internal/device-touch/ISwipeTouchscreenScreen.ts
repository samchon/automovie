import type { IAutoMovieVector3 } from "@automovie/interface";

/** The accepted screen geometry in world coordinates. */
export interface ISwipeTouchscreenScreen {
  center: IAutoMovieVector3;
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  forward: IAutoMovieVector3;
}
