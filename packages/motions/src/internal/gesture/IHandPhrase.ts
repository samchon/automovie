import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import type { handDigits } from "../hand/handDigits";
import type { IHandPlace } from "./IHandPlace";

/** Gesture beats that the hands join in the air, with one return at the end. */
export interface IHandPhrase {
  /**
   * The beats in order.
   *
   * @minItems 1
   */
  readonly beats: readonly IHandPhrase.IBeat[];

  /**
   * Seconds or steady pace from the last beat back to rest. The first beat's
   * `approach` when absent.
   */
  readonly retract?: IHandPhrase.Way;

  /**
   * The instant the hands are back at rest, for a clock that goes on after them.
   * The end of the action when absent.
   */
  readonly back?: string;

  /**
   * The hands keep the place of the last beat, which has a `hold`, past the end of the
   * action. They return when absent.
   */
  readonly stays?: true;

  /** How each arm lies while its hand is away from rest: where the elbow points and what the arm rests on; left to the compiler when absent. */
  readonly arms?: Readonly<Partial<Record<AutoMovieHumanSide, IHandPhrase.IArm>>>;

  /** The quality of the whole phrase; none when absent. */
  readonly manner?: IAutoMovieMotionManner;
}

/** The parts of an {@link IHandPhrase}. */
export namespace IHandPhrase {
  /** The attitude of an arm that the place of its hand leaves open. */
  export type IArm = Pick<IAutoMovieMotionHumanPartReachArm<string>["props"], "elbow" | "rests">;

  /**
   * One beat. The hands arrive at the instant of its `name`, which a cue of
   * speech or music can pin.
   *
   * Repetitions end at `<name>End` and a hold ends at `<name>Leave`. Without
   * them the hands leave for the next beat as they arrive.
   */
  export interface IBeat {
    /** The instant the hands arrive, unlike that of any other beat. */
    readonly name: string;

    /**
     * What each moving hand does. A hand left out stays where its last beat put
     * it, or at rest before its first. With no hand at all the beat only names an
     * instant for the rest of the body, and `approach` states when it comes.
     *
     * @maxItems 2
     */
    readonly hands: readonly IHand[];

    /**
     * Seconds or steady pace of the way here. The performer's `style.transport`
     * over the longest way of a hand when absent.
     */
    readonly approach?: Way;

    /** Strokes between `at` and `to`, or the time of a traced path; none when absent. */
    readonly repeat?: IRepeat | IRepeatWithin;

    /** How long the hands stay after the beat, longer than 0 seconds; not at all when absent. */
    readonly hold?: IAutoMovieMotionHumanPhases.Length;
  }

  /** The strokes of one beat. */
  export interface IRepeat {
    /**
     * Strokes to `to` and back.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly count: number;

    /**
     * Seconds of one stroke, there and back.
     *
     * @exclusiveMinimum 0
     */
    readonly cycle: number;
  }

  /** Strokes that fill a length measured from something else, such as a walk. */
  export interface IRepeatWithin extends Pick<IRepeat, "count"> {
    /** The length of all strokes together. */
    readonly within: IAutoMovieMotionHumanPhases.Length;
  }

  /** The time of a way: seconds, a steady pace, or a length measured from something else. */
  export type Way = IAutoMovieMotionHumanReachTiming | IAutoMovieMotionHumanPhases.Length;

  /** One hand at one beat. */
  export interface IHand {
    /** The hand. */
    readonly side: AutoMovieHumanSide;

    /** The surface of the hand brought to the place; the palm when absent. */
    readonly surface?: IAutoMovieMotionHumanHand.Surface;

    /** Where the hand arrives, and where every stroke starts and ends. */
    readonly at: IHandPlace | IAutoMovieMotionFrameTarget;

    /**
     * Whether the surface lies on the place and touches it. The hand takes the
     * place's frame in free air when absent.
     */
    readonly touch?: true;

    /** The far end of each stroke of the beat's `repeat`; the hand stays at `at` when absent. */
    readonly to?: IHandPlace | IAutoMovieMotionFrameTarget;

    /** Whether the far end is touched too. In free air when absent. */
    readonly touchTo?: true;

    /**
     * A prefix that names the far end of each stroke, such as `clap` for `clap1`
     * and `clap2`; the ends have no names when absent.
     */
    readonly events?: string;

    /**
     * A path drawn in the frame of `at` through the beat's `repeat`, instead of
     * strokes; none when absent. With `touch` the surface slides on the place.
     */
    readonly trace?: {
      /** The path. */
      readonly path: IAutoMovieMotionHumanTrace.IPath;

      /** Where the hand stays after the path; it leaves the path's end when absent. */
      readonly stay?: IHandPlace | IAutoMovieMotionFrameTarget;
    };

    /** What the digits show from the arrival on; as the last beat left them when absent. */
    readonly fingers?: handDigits.Fingers;
  }
}
