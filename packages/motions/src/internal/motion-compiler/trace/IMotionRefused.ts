import type { IAutoMovieScheduleCallbackError } from "@automovie/interface";

import type { IMotionExecution } from "./IMotionExecution";

/**
 * One refused placement or skipped alignment, independent of finding count.
 * A source can be reported again when its effects reach another consumer.
 */
export interface IMotionRefused extends IMotionExecution {
  readonly type: "refused";
  /**
   * Index in the binding's refusal stream, before any public film-time sort.
   *
   * @minimum 0
   */
  readonly ordinal: number;
  /** The owning callback, or an unhandled final scheduling refusal. */
  readonly axis: IAutoMovieScheduleCallbackError["axis"] | "resolution";
  /**
   * Earlier refusal responsible for the missing input, when known.
   *
   * @minimum 0
   */
  readonly cause?: number;
  /** Proposed placement time in film seconds. */
  readonly start: number;
}
