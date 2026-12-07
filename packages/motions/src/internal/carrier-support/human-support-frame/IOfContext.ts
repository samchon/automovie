import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

/**
 * What `HumanSupportFrame` reads of an action's context: its entry's supports
 * and its carrier's support.
 */
export interface IOfContext {
  /**
   * The entry's supports.
   */
  entry: Pick<IAutoMovieMotionHumanEntryState, "supports">;

  /**
   * The carrier an overlay rides, with what it stands on.
   */
  carrier?: Pick<IAutoMovieMotionHumanActionContext.ICarrier, "support">;
}
