import type { IAutoMovieMotionSpeechPhrase } from "@automovie/interface";

/** A phrase of a placed line, in film seconds. */
export interface ISpokenPhrase {
  readonly start: number;
  readonly end: number;

  /** How the pitch leaves it; null when the voice is cut before its end. */
  readonly ending: IAutoMovieMotionSpeechPhrase["ending"] | null;
}
