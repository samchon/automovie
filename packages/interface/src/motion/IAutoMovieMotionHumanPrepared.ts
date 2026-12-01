import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { AutoMovieMotionHumanChannelClaim } from "./AutoMovieMotionHumanChannelClaim";
import type { IAutoMovieMotionHumanBalance } from "./IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanPreparedCuts } from "./IAutoMovieMotionHumanPreparedCuts";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";

/**
 * A prepared motion: what an action template returns. It is data, and the
 * functions of time a motion that is no curve of keys reads, so no reader can
 * plan or search again; `AutoMovieMotionHumanEvaluator.sample` reads it at any
 * second.
 */
export interface IAutoMovieMotionHumanPrepared
  extends IAutoMovieMotionHumanPreparedPart {
  /** The motion's length, seconds. */
  duration: number;

  /** The decisive instant's event name; none when absent. */
  decisive?: string;

  /** The family a cut row names it by; the playing's name when absent. */
  family?: AutoMovieMotionHumanActionKey;

  /** The cuts it may be cut into, by the next act's name or family. */
  interrupts: IAutoMovieMotionHumanPreparedCuts;

  /** The cuts it accepts, by the act it follows; the source's when absent. */
  accepts?: IAutoMovieMotionHumanPreparedCuts;

  /** Whether it may be played over another act; false when absent. */
  overlay?: boolean;

  /** Whether the physical policy may move it; false when absent. */
  physical?: boolean;

  /** The balance it keeps by default; none when absent. */
  balance?: IAutoMovieMotionHumanBalance;

  /** Channels an overlay may take, and when; none when absent. */
  yields?: readonly AutoMovieMotionHumanChannelClaim[];
}
