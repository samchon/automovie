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
  readonly format: "midi" | "musicxml";

  /**
   * Ticks per quarter note, a whole number from 1: the MIDI file's division,
   * or a multiple of every MusicXML `divisions` value, so every MusicXML
   * duration lands on a whole tick. It is at least 960 where grace notes or
   * ornaments are played out.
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

  /**
   * The beats in tick order, as the meters divide the bars: none before the
   * first meter, and none in a file that states no meter.
   */
  readonly beats: readonly IAutoMovieDecodedScore.IBeat[];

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

  /**
   * One beat of a bar. A simple meter beats its denominator's note value (3/4
   * three quarter notes); a compound one, whose numerator is a multiple of 3
   * from 6 over an eighth or shorter, beats three of them at once (6/8 two
   * dotted quarter notes, 3/8 one); an added meter such as 3+2/8 beats each
   * group. A pickup bar beats from where a full bar would start, so its first
   * note may fall on a later beat.
   */
  export interface IBeat {
    /**
     * Tick it falls on.
     *
     * @type uint
     */
    readonly tick: number;

    /** Score seconds it falls on; null when no tempo is set at or before it. */
    readonly second: number | null;

    /**
     * Zero-based bar it falls in: the MusicXML `measure` in document order, or
     * the MIDI bar counted from the first meter.
     *
     * @type uint
     */
    readonly bar: number;

    /**
     * Its place in the bar, from 1 for the downbeat.
     *
     * @type uint
     * @minimum 1
     */
    readonly beat: number;
  }

  /** One sounded note. */
  export interface INote {
    /**
     * Zero-based MIDI track, or MusicXML `part` in document order, it is read
     * from.
     *
     * @type uint
     */
    readonly track: number;

    /**
     * Zero-based MIDI channel; null in MusicXML, which plays a part without
     * one.
     *
     * @type uint
     * @maximum 15
     */
    readonly channel: number | null;

    /**
     * MIDI key number; 60 is middle C.
     *
     * @type uint
     * @maximum 127
     */
    readonly pitch: number;

    /**
     * Attack velocity, 1 to 127; null in MusicXML, which states loudness as
     * dynamics, not velocity.
     *
     * @type uint
     */
    readonly velocity: number | null;

    /**
     * Tick it sounds from.
     *
     * @type uint
     */
    readonly onset: number;

    /**
     * Ticks it sounds for; zero when it is released at its onset. In a score as
     * written, a grace note has zero.
     *
     * @type uint
     */
    readonly duration: number;

    /** MusicXML `voice` within its part; null when none is written, or in MIDI. */
    readonly voice: string | null;

    /**
     * MusicXML `staff` within its part, from 1; null when none is written, or
     * in MIDI.
     *
     * @type uint
     * @minimum 1
     */
    readonly staff: number | null;

    /**
     * The MusicXML `fingering` written on the note, 1 for the thumb to 5 for
     * the little finger; null when none is written, or in MIDI.
     *
     * @type uint
     * @minimum 1
     * @maximum 5
     */
    readonly fingering: number | null;

    /**
     * Score seconds it sounds from and is released at, under the tempo map;
     * null when no tempo is set at or before its onset.
     */
    readonly seconds: { readonly start: number; readonly end: number } | null;
  }

  /** One thing read but not interpreted. */
  export interface IUnsupported {
    /**
     * What it is: a MIDI note-on never released; no tempo at tick 0; a
     * MusicXML repeat or ending, which is not expanded; a cue or unpitched
     * note, or one with a microtonal alteration, which is left out; a grace
     * note or an ornament whose playing the file leaves open, which is played
     * by the convention in the reason; a fermata, which adds no time, so its
     * pause is the author's to give; a fingering that is not one finger from 1
     * to 5, or a note with none written; a tempo given as a metric
     * modulation; a meter that is not one fraction; or a direction moved by an
     * `offset`, which is placed without it.
     */
    readonly kind:
      | "unterminatedNote"
      | "missingTempo"
      | "repeat"
      | "graceNote"
      | "cueNote"
      | "unpitchedNote"
      | "microtone"
      | "ornament"
      | "fermata"
      | "fingering"
      | "missingFingering"
      | "metricModulation"
      | "meter"
      | "directionOffset";

    /**
     * Zero-based track or part; null for the whole score.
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
