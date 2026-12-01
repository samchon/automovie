import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { AutoMovieMotionHumanChannelClaim } from "./AutoMovieMotionHumanChannelClaim";
import type { IAutoMovieMotionHumanBalance } from "./IAutoMovieMotionHumanBalance";
import type { IAutoMovieMotionHumanInterruptRow } from "./IAutoMovieMotionHumanInterruptRow";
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

  /** The family a cut row names it by; the playing's name when absent. */
  family?: AutoMovieMotionHumanActionKey;

  /** The cuts it may be cut into, by the next act's name or family. */
  interrupts: IAutoMovieMotionHumanPrepared.Cuts;

  /** The cuts it accepts, by the act it follows; the source's when absent. */
  accepts?: IAutoMovieMotionHumanPrepared.Cuts;

  /** Whether it may be played over another act; false when absent. */
  overlay?: boolean;

  /** Whether the physical policy may move it; false when absent. */
  physical?: boolean;

  /** The balance it keeps by default; none when absent. */
  balance?: IAutoMovieMotionHumanBalance;

  /** Channels an overlay may take, and when; none when absent. */
  yields?: readonly AutoMovieMotionHumanChannelClaim[];
}

/** A prepared motion's parts. */
export namespace IAutoMovieMotionHumanPrepared {
  /** Cuts by the other act's name or family, or by `any`. */
  export type Cuts = Readonly<
    Partial<
      Record<
        AutoMovieMotionHumanActionKey | "any",
        readonly IAutoMovieMotionHumanInterruptRow[]
      >
    >
  >;
}
