import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/**
 * A layer that runs inside a window instead of the whole film.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanLayerScheduled
  extends IAutoMovieMotionHumanLayer.IWindowTiming {
  /** The variant's tag. */
  type: "scheduled";

  /** The layer played inside the window. */
  layer: IAutoMovieMotionHumanLayer;
}
