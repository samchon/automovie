import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/** A layer that runs for the whole film without fading. */
export interface IAutoMovieMotionHumanLayerWholeFilm
  extends IAutoMovieMotionHumanLayer.IWholeFilmOptions {
  /** Discriminant of the whole-film source. */
  type: "wholeFilm";

  /** The layer applied throughout. */
  layer: IAutoMovieMotionHumanLayer;

  /** Never present: the source wraps a layer rather than being one. */
  apply?: never;
}
