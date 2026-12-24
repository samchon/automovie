import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTargetRoot } from "../../frame/IAutoMovieMotionFrameTargetRoot";
import type { IAutoMovieMotionHumanCue } from "./IAutoMovieMotionHumanCue";

/**
 * A declared cue track: what the instants follow, which the compiler turns into
 * named film seconds (`IAutoMovieMotionHumanPerformance.IInput.cues`).
 *
 * A refused row is reported with its place in the track, and the rows before it
 * stay on the track.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export type IAutoMovieMotionHumanCueTrack =
  | IAutoMovieMotionHumanCueTrack.ISectionWave
  | IAutoMovieMotionHumanCueTrack.IOrders
  | IAutoMovieMotionHumanCueTrack.IInstants
  | IAutoMovieMotionHumanCueTrack.IBeats
  | IAutoMovieMotionHumanCueTrack.IPulse
  | IAutoMovieMotionHumanCueTrack.IPassing
  | IAutoMovieMotionHumanCueTrack.IDialogue;

/** The sources a cue track can follow. */
export namespace IAutoMovieMotionHumanCueTrack {
  /**
   * One `section` cue per section of a crowd, in list order. With path
   * distances, a section responds at `from + distance / speed`.
   */
  export interface ISectionWave {
    /** The variant's tag. */
    type: "sectionWave";

    /** The sections' film seconds, or their distances with origin and speed. */
    wave: IAutoMovieMotionHumanCue.ISectionWave;
  }

  /**
   * For each command its preparatory word `${word}Caution`, when it has one, and
   * its word of execution `${word}`, in film order.
   */
  export interface IOrders {
    /** The variant's tag. */
    type: "orders";

    /** The commands, in the order given. */
    orders: readonly IAutoMovieMotionHumanCue.IOrder[];
  }

  /** The published instants of something that is not an action, in time order. */
  export interface IInstants {
    /** The variant's tag. */
    type: "instants";

    /** What publishes the instants. */
    source: IAutoMovieMotionHumanCue.IInstants;

    /** The labels to keep; every label when absent. */
    names?: readonly string[];
  }

  /**
   * A `beat` at every beat, and at the first beat of each bar a `downbeat` at
   * the same second, listed before that beat.
   */
  export interface IBeats {
    /** The variant's tag. */
    type: "beats";

    /** The tempo, the first beat, the count and the meter. */
    beats: IAutoMovieMotionHumanCue.IBeats;
  }

  /**
   * A `beat` at each stroke of one person among many, such as a clap, at a tempo
   * of their own or in step with the others.
   *
   * The seed and the key settle the draws, so a person's track does not depend on
   * who else is there.
   */
  export interface IPulse {
    /** The variant's tag. */
    type: "pulse";

    /** The film second from which the strokes may fall. */
    start: number;

    /** The film second before which the last stroke falls. */
    end: number;

    /** The seed the draws start from. */
    seed: string;

    /** Whose draws they are, such as a subject id. */
    key: string;

    /** The range the person's own rate is drawn from. */
    own: IPulseRange;

    /**
     * Whether a person at their own rate starts up to one of their periods after
     * `start`, drawn; at `start` when false.
     */
    staggered: boolean;

    /** The rhythm the person may join, which strokes first at `start`. */
    shared: IPulseShared;
  }

  /** A range of rates. */
  export interface IPulseRange {
    /**
     * The least rate, strokes per second.
     *
     * @exclusiveMinimum 0
     */
    minimum: number;

    /**
     * The greatest rate, strokes per second, at least `minimum`.
     *
     * @exclusiveMinimum 0
     */
    maximum: number;
  }

  /** A rhythm people fall into together. */
  export interface IPulseShared {
    /**
     * Its rate, strokes per second.
     *
     * @exclusiveMinimum 0
     */
    rate: number;

    /**
     * The chance that the person joins it, drawn once.
     *
     * @minimum 0
     * @maximum 1
     */
    chance: number;
  }

  /**
   * A front passing over one place, such as a stadium wave over a seat: `rise`
   * when it arrives, `peak` halfway through its width and `down` when it has
   * passed.
   */
  export interface IPassing {
    /** The variant's tag. */
    type: "passing";

    /**
     * The place it passes over: a point in world metres, or where a performer
     * starts.
     */
    at: IAutoMovieVector3 | IAutoMovieMotionFrameTargetRoot;

    /**
     * Where the front starts, world metres. A place at or behind it rises at
     * `time`.
     */
    from: IAutoMovieVector3;

    /** The way it travels, a unit vector in world axes. */
    direction: IAutoMovieVector3;

    /** The film second it starts. */
    time: number;

    /**
     * Metres per second.
     *
     * @exclusiveMinimum 0
     */
    speed: number;

    /**
     * Its width along `direction`, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;
  }

  /**
   * For each line `lineStart`, its `accent`s and `phraseEnd`s, and `lineEnd`,
   * in film order across the lines.
   */
  export interface IDialogue {
    /** The variant's tag. */
    type: "dialogue";

    /** The lines, in the order spoken. */
    lines: readonly IAutoMovieMotionHumanCue.ILine[];
  }
}
