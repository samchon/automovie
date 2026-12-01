import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/** A layer built from its own window once the window is placed. */
export interface IAutoMovieMotionHumanLayerFactory
  extends IAutoMovieMotionHumanLayer.IWindowTiming {
  /** Discriminant of the windowed layer factory. */
  type: "factory";

  /** Builds the layer from the window's film seconds. */
  factory: IAutoMovieMotionHumanLayer.LayerFactory;

  /** Never present: the factory supplies the layer. */
  layer?: never;

  /** Never present: the source wraps a layer rather than being one. */
  apply?: never;
}
