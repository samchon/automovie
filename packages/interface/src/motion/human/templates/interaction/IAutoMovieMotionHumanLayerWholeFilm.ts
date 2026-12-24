import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/**
 * A layer that runs for the whole film without fading: the same as giving the
 * layer alone.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerWholeFilm {
  /** The variant's tag. */
  type: "wholeFilm";

  /** The layer applied throughout. */
  layer: IAutoMovieMotionHumanLayer;
}
