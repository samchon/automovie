import type { IAutoMovieDialogueChannel } from "./IAutoMovieDialogueChannel";
import type { IAutoMovieDialogueMouthRange } from "./IAutoMovieDialogueMouthRange";

/**
 * A film's dialogue mouths: for each adopted line and each actor its speaker
 * binds to, the mouth values that line gives the actor while it speaks.
 *
 * Render's `planDialogueMouths` builds it from the admitted lines on
 * the film clock. A draw host hands it to the drawn subject once, before the
 * first picture, and it crosses into the draw page as JSON. Engine's
 * `sampleDialogueMouth` reads one actor's mouth from it at any
 * second.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieDialogueMouthTrack {
  /** Film frames per second; frame `f` stands for film second `f / fps`. */
  fps: number;

  /**
   * One entry per line and bound actor, in sound-list order. Where two lines
   * of one actor overlap, the later-starting line moves the mouth from its
   * start frame.
   */
  lines: IAutoMovieDialogueMouthTrack.ILine[];
}

/** Members of a film's dialogue mouths. */
export namespace IAutoMovieDialogueMouthTrack {
  /** One line's mouth values for one actor over the frames it speaks. */
  export interface ILine {
    /** Line id. */
    line: string;

    /** An actor the line's speaker binds to. */
    actor: string;

    /**
     * First frame of the speech span, a nonnegative integer.
     *
     * @minimum 0
     */
    startFrame: number;

    /** Exclusive last frame of the speech span, after `startFrame`. */
    endFrame: number;

    /**
     * The envelope jaw opening in millimetres at the incisors, one per frame
     * from `startFrame` to `endFrame − 1`, from the line's own frame levels
     * (`AutoMovieFilmSound.dialogueEnvelopeJaws`).
     */
    jaw: number[];

    /**
     * The line's viseme ranges on the emission clock, when its receipt has
     * phoneme chunks; null for a line without chunks.
     */
    ranges: IAutoMovieDialogueMouthRange[] | null;

    /**
     * How far the jaw opens in the line's visemes, against a voice at
     * conversation level, from the line's `volume`. The envelope jaw already
     * follows the recorded level, so it takes no such factor. Omitted: 1.
     */
    voiceEffort?: number;

    /** The channels that the actor's binding ties to the voice. Omitted: none. */
    channels?: readonly IAutoMovieDialogueChannel[];
  }
}
