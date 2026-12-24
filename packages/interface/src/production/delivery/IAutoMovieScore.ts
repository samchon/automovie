import type { IAutoMovieDecodedScore } from "./IAutoMovieDecodedScore";

/**
 * A score as its file states it, for any instrument or voice.
 *
 * Every position is a tick of `clock`. The notes stand once, as written, and
 * `played` gives the order in which repeats and jumps play the bars.
 * {@link IAutoMovieDecodedScore} is the part of it that a keyboard sounds.
 */
export interface IAutoMovieScore {
  /** The format it was read from. */
  readonly format: IAutoMovieDecodedScore["format"];

  /** What a tick is. */
  readonly clock: IAutoMovieScore.IQuarterClock | IAutoMovieScore.ISecondClock;

  /** Tempo changes in tick order, at most one per tick. */
  readonly tempos: readonly IAutoMovieDecodedScore.ITempo[];

  /** The meter changes in tick order; empty when the file states none. */
  readonly meters: readonly IAutoMovieScore.IMeter[];

  /** The written bars in order. A MIDI file has them from its first meter on. */
  readonly bars: readonly IAutoMovieScore.IBar[];

  /** The bars in the order in which they are played. */
  readonly played: readonly IAutoMovieScore.IPlayedBar[];

  /** The beats of the written bars that have a meter, in tick order. */
  readonly beats: readonly IAutoMovieDecodedScore.IBeat[];

  /**
   * The notes, by onset, then track, channel and pitch. The grace notes at an onset
   * stand before its other notes of the channel, in their written order.
   */
  readonly notes: readonly IAutoMovieScore.INote[];

  /** What the reader read but did not interpret. */
  readonly unsupported: readonly IAutoMovieDecodedScore.IUnsupported[];
}

/** Parts of {@link IAutoMovieScore}. */
export namespace IAutoMovieScore {
  /** What the file does not decide. */
  export interface IOptions {
    /**
     * Choose how a meter beats. `compound` gives one beat for three counts. A
     * numerator that is no multiple of three is read as simple, with a finding.
     * `simple` gives one beat per count. Null leaves the choice to the reader: compound for a multiple
     * of three over an eighth or shorter, else simple. A meter that writes its
     * own groups is not asked about.
     */
    readonly grouping?: (
      meter: IAutoMovieDecodedScore.IMeter,
    ) => "compound" | "simple" | null;
  }

  /** Ticks that divide a quarter note, so a tempo decides how long one lasts. */
  export interface IQuarterClock {
    readonly type: "quarter";

    /**
     * Ticks per quarter note.
     *
     * @type uint
     * @minimum 1
     */
    readonly ticks: number;
  }

  /** Ticks that divide a second by a time code; no tempo changes them. */
  export interface ISecondClock {
    readonly type: "second";

    /**
     * Ticks in `denominator` seconds.
     *
     * @type uint
     * @minimum 1
     */
    readonly numerator: number;

    /**
     * Seconds that hold `numerator` ticks.
     *
     * @type uint
     * @minimum 1
     */
    readonly denominator: number;
  }

  /** One meter, held until the next. */
  export interface IMeter extends IAutoMovieDecodedScore.IMeter {
    /** Counts of each written group, such as 2, 2 and 3; null for one number. */
    readonly groups: readonly number[] | null;

    /**
     * Whether the file leaves open how the bar beats: 6/4 is two beats or six.
     * It is read as simple until `grouping` decides it.
     */
    readonly ambiguous: boolean;
  }

  /** One written bar. */
  export interface IBar {
    /** Tick it starts at. */
    readonly tick: number;

    /** Ticks it lasts. */
    readonly length: number;

    /** The number or name printed on it; null when none is written. */
    readonly name: string | null;
  }

  /** One playing of a bar. */
  export interface IPlayedBar {
    /** Index in `bars`. */
    readonly bar: number;

    /** How often the bar has been played, this playing included. */
    readonly pass: number;

    /**
     * Seconds into the performance at which it starts, under the tempo written
     * at each place; null when a tempo is missing before it.
     */
    readonly second: number | null;
  }

  /** One written note, sounded or not. */
  export interface INote extends Omit<
    IAutoMovieDecodedScore.INote,
    "pitch" | "fingering"
  > {
    /**
     * Sounding height in semitones, middle C being 60. A quarter tone gives a
     * half. Null for a note of no height, such as a drum's.
     */
    readonly pitch: number | null;

    /** Staff position of a note of no height; null for any other. */
    readonly display: IDisplay | null;

    /** The instrument the note names; null when it names none. */
    readonly instrument: IInstrument | null;

    /**
     * For a grace note what the file says of the time it takes, by attribute;
     * else null. A grace note has no duration of its own. `make-time` is in ticks.
     */
    readonly grace: Readonly<Record<string, string>> | null;

    /** Whether a grace note sounds in one chord with the one before it. Omitted, it follows it. */
    readonly chord?: boolean;

    /** Whether it is a cue, printed for the reader and not played. */
    readonly cue: boolean;

    /**
     * Everything the file notes about it, as written: each child of
     * `notations`, such as `technical` with its `fingering`, `string` or
     * `up-bow`. A tied note holds the marks of all its parts.
     */
    readonly marks: readonly IMark[];
  }

  /** Where a note of no height is printed. */
  export interface IDisplay {
    /** Step from A to G as on a treble staff; null when none is written. */
    readonly step: string | null;

    /** Octave, 4 starting at middle C; null when none is written. */
    readonly octave: number | null;
  }

  /** One instrument of a part, such as a drum of a kit. */
  export interface IInstrument {
    /** Id in the file. */
    readonly id: string;

    /** Name in the part list; null when it is not declared there. */
    readonly name: string | null;

    /** MIDI key that sounds it, from 0; null when the file gives none. */
    readonly key: number | null;
  }

  /** One written mark with its parts. */
  export interface IMark {
    /** Name of the element. */
    readonly type: string;

    /** Its text, or "". */
    readonly text: string;

    /** Its attributes by name. */
    readonly attributes: Readonly<Record<string, string>>;

    /** The marks inside it. */
    readonly children: readonly IMark[];
  }
}
