/**
 * A score read from a file: its tempo map, meters and notes on one tick grid,
 * and what the reader did not interpret.
 *
 * Positions are whole ticks of `division` per quarter note, so a position in
 * quarter notes is `tick / division`, exactly. Seconds follow the tempo map:
 * from a tempo's `tick` on, each quarter note lasts its `secondsPerQuarter`.
 */
export interface IAutoMovieDecodedScore {
  /** The format it was read from. */
  readonly format: "midi";

  /**
   * Ticks per quarter note, a whole number from 1.
   *
   * @type uint
   * @minimum 1
   */
  readonly division: number;

  /**
   * The tempo changes in tick order, the first at tick 0 when the file sets a
   * tempo there. Empty when the file sets none; then no note has seconds.
   */
  readonly tempos: readonly IAutoMovieDecodedScore.ITempo[];

  /** The meter changes in tick order; empty when the file states none. */
  readonly meters: readonly IAutoMovieDecodedScore.IMeter[];

  /** The notes, by onset, then track, channel and pitch. */
  readonly notes: readonly IAutoMovieDecodedScore.INote[];

  /** What the reader read but did not interpret, in file order. */
  readonly unsupported: readonly IAutoMovieDecodedScore.IUnsupported[];
}

/** Parts of {@link IAutoMovieDecodedScore}. */
export namespace IAutoMovieDecodedScore {
  /** One tempo, held until the next. */
  export interface ITempo {
    /**
     * Tick it starts at.
     *
     * @type uint
     */
    readonly tick: number;

    /** Seconds one quarter note lasts, positive. */
    readonly secondsPerQuarter: number;

    /** Seconds into the score at `tick`, counted from tick 0 under the map. */
    readonly second: number;
  }

  /** One meter, held until the next. */
  export interface IMeter {
    /**
     * Tick it starts at.
     *
     * @type uint
     */
    readonly tick: number;

    /**
     * Beats per bar.
     *
     * @type uint
     */
    readonly numerator: number;

    /**
     * The note value of a beat: 4 for a quarter, 8 for an eighth.
     *
     * @type uint
     */
    readonly denominator: number;
  }

  /** One sounded note. */
  export interface INote {
    /**
     * Zero-based track it is read from.
     *
     * @type uint
     */
    readonly track: number;

    /**
     * Zero-based MIDI channel.
     *
     * @type uint
     * @maximum 15
     */
    readonly channel: number;

    /**
     * MIDI key number; 60 is middle C.
     *
     * @type uint
     * @maximum 127
     */
    readonly pitch: number;

    /**
     * Attack velocity, 1 to 127.
     *
     * @type uint
     */
    readonly velocity: number;

    /**
     * Tick it sounds from.
     *
     * @type uint
     */
    readonly onset: number;

    /**
     * Ticks it sounds for; zero when it is released at its onset.
     *
     * @type uint
     */
    readonly duration: number;

    /**
     * Score seconds it sounds from and is released at, under the tempo map;
     * null when no tempo is set at or before its onset.
     */
    readonly seconds: { readonly start: number; readonly end: number } | null;
  }

  /** One thing read but not interpreted. */
  export interface IUnsupported {
    /** What it is. */
    readonly kind: "unterminatedNote" | "missingTempo";

    /**
     * Zero-based track; null for the whole score.
     *
     * @type uint
     */
    readonly track: number | null;

    /**
     * Tick it is at.
     *
     * @type uint
     */
    readonly tick: number;

    /** What was left out and why. */
    readonly reason: string;
  }
}
