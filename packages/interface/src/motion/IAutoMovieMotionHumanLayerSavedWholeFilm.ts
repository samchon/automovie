import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

export interface IAutoMovieMotionHumanLayerSavedWholeFilm
  extends
    IAutoMovieMotionHumanLayer,
    IAutoMovieMotionHumanLayer.IWholeFilmOptions {
  type?: never;
  layer?: never;
}
