import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { handDigits } from "../hand/handDigits";
import type { IHandPhrase } from "./IHandPhrase";
import type { IHandPlace } from "./IHandPlace";

/**
 * The beats of a hand phrase that marks stresses: a lift before each stroke.
 *
 * @todo Waits for a declaration repeated n times or on each cue as data. Then one lift
 *   and one stroke are stated for all stresses.
 */
export function speechBeats(props: speechBeats.IProps): IHandPhrase {
  const { hands, count, rise, strike, approach, hold, retract, manner } = props;
  const beats: IHandPhrase.IBeat[] = [];
  for (let i = 1; i <= count; ++i) {
    const way = i === 1 ? approach : rise;
    beats.push(
      {
        name: `raised${i}`,
        ...(way === undefined ? {} : { approach: way }),
        hands: hands.map(({ side, raised }) => ({ side, ...raised })),
      },
      {
        name: `beat${i}`,
        approach: strike,
        ...(i < count || hold === undefined ? {} : { hold }),
        hands: hands.map(({ side, struck }) => ({ side, ...struck })),
      },
    );
  }
  return {
    beats,
    ...(retract === undefined ? {} : { retract }),
    ...(manner === undefined ? {} : { manner }),
  };
}

/** Companion types of {@link speechBeats}. */
export namespace speechBeats {
  /** A hand's place and digits at one end of a beat. */
  export interface IEnd {
    /** Where the hand is. */
    readonly at: IHandPlace | IAutoMovieMotionFrameTarget;

    /** What the digits show there; as they were when absent. */
    readonly fingers?: handDigits.Fingers;
  }

  /** The two ends of a beat, stated for the hand that acts. */
  export interface IStyle {
    /** The hand lifted before the stress. */
    readonly raised: IEnd;

    /** The hand at the stress. */
    readonly struck: IEnd;
  }

  /** One beating hand. */
  export interface IHand extends IStyle {
    /** The hand. */
    readonly side: AutoMovieHumanSide;
  }

  /** A run of beats. */
  export interface IProps {
    /**
     * The hands that beat together.
     *
     * @minItems 1
     * @maxItems 2
     */
    readonly hands: readonly IHand[];

    /**
     * Beats.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /** Seconds or steady pace of the stroke down to a stress. */
    readonly strike: IAutoMovieMotionHumanReachTiming;

    /** Seconds or steady pace of the lift back between two beats. */
    readonly rise: IAutoMovieMotionHumanReachTiming;

    /** Seconds or steady pace from rest to the first lift. The performer's `style.transport` when absent. */
    readonly approach?: IAutoMovieMotionHumanReachTiming;

    /**
     * Seconds the hands stay at the last stress; none when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly hold?: number;

    /** Seconds or steady pace back to rest; `approach` when absent. */
    readonly retract?: IAutoMovieMotionHumanReachTiming;

    /** The quality of the beats; none when absent. */
    readonly manner?: IAutoMovieMotionManner;
  }
}
