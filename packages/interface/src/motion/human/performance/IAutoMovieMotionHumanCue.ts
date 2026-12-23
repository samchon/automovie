import type { IAutoMovieMotionHumanCueSavedSectionMetres } from "./IAutoMovieMotionHumanCueSavedSectionMetres";
import type { IAutoMovieMotionHumanCueSavedSectionSeconds } from "./IAutoMovieMotionHumanCueSavedSectionSeconds";
import type { IAutoMovieMotionHumanCueSectionMetres } from "./IAutoMovieMotionHumanCueSectionMetres";
import type { IAutoMovieMotionHumanCueSectionSeconds } from "./IAutoMovieMotionHumanCueSectionSeconds";

/**
 * Cue tracks: the named instants for speech, music and staged actions, to sync
 * to and cut on (`IAutoMovieMotionHumanPerformance.IInput.cues`).
 *
 * The screenplay and the score decide these instants; nothing here listens to
 * audio or guesses a stress. A track is a list of named film seconds, so a
 * production may also write one by hand for anything else that happens at a
 * known time.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export namespace IAutoMovieMotionHumanCue {
  /**
   * Timing for successive sections along an authored path or for sections
   * responding at authored film seconds. The list order is the cue index.
   */
  export type ISectionWave =
    | IAutoMovieMotionHumanCueSectionSeconds
    | IAutoMovieMotionHumanCueSectionMetres
    | IAutoMovieMotionHumanCueSavedSectionSeconds
    | IAutoMovieMotionHumanCueSavedSectionMetres;

  /**
   * Clock and meter used to emit a beat track.
   *
   * Each beat yields a `beat` cue. The first beat of each bar also yields a
   * `downbeat` at the same second. Read `beat` occurrence 5 for the sixth beat
   * or `downbeat` occurrence 1 for the start of the second bar. The cue builder
   * checks that all seconds and the output array can be represented before
   * emitting the track.
   */
  export interface IBeats {
    /**
     * Positive tempo in beats per minute. Fractional tempo is allowed. A walk
     * keeping step takes one step per beat. Quick and double time in drill use
     * 120 and 180 BPM, respectively.
     *
     * @exclusiveMinimum 0
     */
    bpm: number;

    /** Film second of the first downbeat. Defaults to 0. */
    start?: number;

    /**
     * Number of beats to emit, positive.
     *
     * @exclusiveMinimum 0
     */
    count: number;

    /**
     * Beats per bar, positive. Defaults to 4.
     *
     * @exclusiveMinimum 0
     */
    meter?: number;
  }

  /**
   * A dialogue track: for each line `lineStart`, its `accent`s and
   * `phraseEnd`s, and `lineEnd`, in film order across the lines, so `{ event:
   * "accent", index: 3 }` is the fourth stressed syllable of the scene and `{
   * event: "lineEnd", index: 0 }` the end of the first line. Those scene-wide
   * ordinals shift when an earlier line gains or loses a cue.
   *
   * A line with an `id` also publishes its own instants under that id, so a
   * reference stays on its line through edits elsewhere: `${id}/lineStart`,
   * `${id}/accent` (occurrence `k` is the line's own `k`-th stress),
   * `${id}/phraseEnd`, `${id}/lineEnd`, and `${id}/mark/${name}` for each
   * mark. One spoken line.
   */
  export interface ILine {
    /**
     * The line's id, the same as `IAutoMovieProductionDialogueLine.id`; unique
     * on the track and without `/`. No line-local instants when absent.
     */
    id?: string;

    /**
     * Named points in the line, as SSML 1.1 `<mark>` names them (section
     * 3.3.2), from the speech receipt or the author; names are unique within
     * the line. None when absent.
     */
    marks?: readonly IAutoMovieMotionHumanCue.IMark[];

    /** Film second the line starts. */
    start: number;

    /** Film second it ends. */
    end: number;

    /** Film seconds of its stressed syllables, in order; none when absent. */
    accents?: readonly number[];

    /** Film seconds its phrases end inside the line, in order; none when absent. */
    phrases?: readonly number[];
  }

  /** One named point of a line. */
  export interface IMark {
    /** The mark's name, unique within its line. */
    name: string;

    /** Film second of the mark, within its line. */
    time: number;
  }

  /**
   * A command track: for each order its preparatory word `${word}Caution` (when
   * it has one) and its word of execution `${word}`, in film order, as drill
   * gives a command in two parts (US Army TC 3-21.5: the preparatory command
   * and the command of execution). An action synced to a word with `latency:
   * "reaction"` is warned when its preparatory word is on the track. The words'
   * seconds are the screenplay's. One spoken command.
   */
  export interface IOrder {
    /**
     * The command's name, which names its instants: the word of execution is
     * `${word}` and the preparatory word `${word}Caution`.
     */
    word: string;

    /** Film second of the word of execution. */
    time: number;

    /** Seconds the preparatory word comes before it; none when absent. */
    caution?: number;
  }

  /**
   * Published instants of something that is not an action: a ride's footfalls,
   * a band's cues.
   */
  export interface IInstants {
    /** The instants, each named, at film seconds. */
    instants: readonly IInstantsInstant[];
  }

  /** One element of `instants` of `IInstants`. */
  export interface IInstantsInstant {
    /** Cue label used by synchronisation lookup. */
    label: string;
    /** Cue instant in performance seconds. */
    time: number;
  }
}
