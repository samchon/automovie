import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

/**
 * An action's named events and duration are sufficient to resolve its own
 * bounds.
 */
export interface ITiming extends Pick<
  IAutoMovieMotionHumanActionPlan,
  "end"
> {
  /**
   * The events on that clock, in order and expressed as duration shares.
   */
  events: readonly IAutoMovieMotionEvent[];
}
