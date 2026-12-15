import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";

/** A scheduled layer saved before the `type` tag. */
export interface IAutoMovieMotionHumanLayerSavedScheduled
  extends IAutoMovieMotionHumanLayer.IWindowTiming {
  /** Absent from a record saved before the tag. */
  type?: never;
  /** The scheduled layer, or the factory that builds it. */
  layer: IAutoMovieMotionHumanLayer | IAutoMovieMotionHumanLayer.LayerFactory;
  /** Absent from a record saved before the tag. */
  factory?: never;
  /** Absent from a record saved before the tag. */
  apply?: never;
}
