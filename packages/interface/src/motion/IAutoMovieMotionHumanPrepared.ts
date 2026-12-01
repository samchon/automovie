import type { AutoMovieMotionHumanChannelClaim } from "./AutoMovieMotionHumanChannelClaim";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";

/**
 * A prepared motion: what an action template returns. It is data alone, so no
 * reader can plan, solve or search again; `AutoMovieMotionHumanEvaluator.sample`
 * reads it at any second.
 */
export interface IAutoMovieMotionHumanPrepared
  extends IAutoMovieMotionHumanPreparedPart {
  /** The motion's length, seconds. */
  duration: number;

  /** The decisive instant's event name; none when absent. */
  decisive?: string;

  /** Channels an overlay may take, and when; the descriptor's when absent. */
  yields?: readonly AutoMovieMotionHumanChannelClaim[];
}
