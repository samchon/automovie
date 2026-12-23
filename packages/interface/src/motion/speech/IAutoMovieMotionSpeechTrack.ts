import type { IAutoMovieMotionPerformance } from "../IAutoMovieMotionPerformance";
import type { IAutoMovieMotionSpeechLine } from "./IAutoMovieMotionSpeechLine";

/**
 * A line one performer speaks on the film clock, whatever they do meanwhile.
 *
 * It moves the mouth, the jaw and the tongue, and its words and phrases become
 * instants other actions start on (`IAutoMovieMotionSpeechCue`). A performer
 * speaks one line at a time, and names each of their lines once.
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export interface IAutoMovieMotionSpeechTrack extends IAutoMovieMotionSpeechLine {
  /** The performer who speaks. */
  readonly performer: string;

  /**
   * When the line begins: a film second, or a cue such as the end of the line it
   * answers.
   */
  readonly start:
    | number
    | (IAutoMovieMotionPerformance.ICue & IAutoMovieMotionPerformance.IResponse);
}
