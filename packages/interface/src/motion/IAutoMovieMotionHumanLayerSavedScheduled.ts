import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/** A scheduled layer saved before the `type` tag. */
export interface IAutoMovieMotionHumanLayerSavedScheduled
  extends IAutoMovieMotionHumanLayer.IWindowTiming {
  /** Absent from a record saved before the tag. */
  type?: never;
  layer: IAutoMovieMotionHumanLayer | IAutoMovieMotionHumanLayer.LayerFactory;
  factory?: never;
  apply?: never;
}
