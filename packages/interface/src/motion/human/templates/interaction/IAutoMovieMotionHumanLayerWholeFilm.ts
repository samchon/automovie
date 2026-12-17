import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/**
 * A layer that runs for the whole film without fading: the same as giving the
 * layer alone.
 */
export interface IAutoMovieMotionHumanLayerWholeFilm {
  /** The variant's tag. */
  type: "wholeFilm";

  /** The layer applied throughout. */
  layer: IAutoMovieMotionHumanLayer;
}
