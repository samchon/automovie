import type { IAutoMovieDialogueSpeakerBinding } from "./IAutoMovieDialogueSpeakerBinding";
import type { IAutoMovieProductionDialogueLine } from "./IAutoMovieProductionDialogueLine";
import type { IAutoMovieProductionViseme } from "./IAutoMovieProductionViseme";

/** Inputs of binding a line's timed visemes to its speaker's actor. */
export namespace IAutoMovieJoinDialogueVisemes {
  /**
   * A line, the film's speaker bindings and the line's timed visemes.
   *
   * Engine's `joinDialogueVisemes` places each viseme on the emission
   * clock: frame = `line.startFrame + sample × fps / sourceSampleRate`, without
   * propagation delay. A missing speaker, absent binding or several matching
   * bindings returns a not-run outcome with no timeline. A viseme that overlaps
   * the one before it or leaves the line keeps its free part, or is left out
   * when none is free, and a line without a span or without visemes has no
   * range; a warning names each. A rate that is not positive throws. Pauses
   * between visemes become explicit `sil` ranges. The result owns new range
   * records.
   */
  export interface IProps {
    /** Borrowed dialogue line, placed from its start frame. */
    line: IAutoMovieProductionDialogueLine;

    /**
     * Borrowed speaker-to-actor bindings in authored order; exactly one speaker
     * match is required for an available timeline.
     */
    bindings: readonly IAutoMovieDialogueSpeakerBinding[];

    /**
     * Borrowed timed visemes from `AutoMovieFilmSound.phonemesToVisemes`, in
     * spoken order.
     */
    visemes: readonly IAutoMovieProductionViseme[];

    /**
     * The line's model-native sample rate in samples per second, the clock of
     * the visemes' sample bounds.
     */
    sourceSampleRate: number;

    /** Film frames per second. */
    fps: number;
  }
}
