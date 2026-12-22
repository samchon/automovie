import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanLayer,
} from "@automovie/interface";

/** A performer's layer with its window on the film clock. */
export interface ILayerSpan {
  /** Its place among the performer's layers. */
  readonly index: number;
  readonly layer: Context.IData<IAutoMovieMotionHumanLayer>;
  readonly start: number;
  readonly end: number;

  /** Seconds over which it comes in after `start` and goes out before `end`. */
  readonly fade: number;

  /** The film seconds at which the displays of an affect layer start, in their order. */
  readonly onsets: readonly number[];
}
