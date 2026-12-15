import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/** A whole-film layer saved before the `type` tag. */
export interface IAutoMovieMotionHumanLayerSavedWholeFilm
  extends
    IAutoMovieMotionHumanLayer,
    IAutoMovieMotionHumanLayer.IWholeFilmOptions {
  /** Absent from a record saved before the tag. */
  type?: never;
  /** Absent: the record is the layer itself. */
  layer?: never;
}
