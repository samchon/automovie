import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/** A given layer that runs inside its window. */
export interface IAutoMovieMotionHumanLayerValue
  extends IAutoMovieMotionHumanLayer.IWindowTiming {
  /** Discriminant of the windowed layer value. */
  type: "value";

  /** The layer applied inside the window. */
  layer: IAutoMovieMotionHumanLayer;

  /** Never present: a value source needs no factory. */
  factory?: never;

  /** Never present: the source wraps a layer rather than being one. */
  apply?: never;
}
