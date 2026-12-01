import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

export interface IAutoMovieMotionHumanLayerSavedScheduled
  extends IAutoMovieMotionHumanLayer.IWindowTiming {
  type?: never;
  layer: IAutoMovieMotionHumanLayer | IAutoMovieMotionHumanLayer.LayerFactory;
  factory?: never;
  apply?: never;
}
