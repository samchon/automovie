import type { IAutoMovieEventSoundGraph } from "./IAutoMovieEventSoundGraph";
import type { IAutoMovieEventSoundRecording } from "./IAutoMovieEventSoundRecording";

/** Where the sound of one event comes from. */
export type AutoMovieEventSoundSource =
  | IAutoMovieEventSoundRecording
  | IAutoMovieEventSoundGraph;
