import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/** A layer that runs inside a window instead of the whole film. */
export interface IAutoMovieMotionHumanLayerScheduled
  extends IAutoMovieMotionHumanLayer.IWindowTiming {
  /** The variant's tag. */
  type: "scheduled";

  /** The layer played inside the window. */
  layer: IAutoMovieMotionHumanLayer;
}
