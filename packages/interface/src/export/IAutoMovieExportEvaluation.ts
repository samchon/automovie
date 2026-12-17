import type { IAutoMovieExportClips } from "./IAutoMovieExportClips";
import type { IAutoMovieExportRest } from "./IAutoMovieExportRest";
import type { IAutoMovieExportSnapshot } from "./IAutoMovieExportSnapshot";

/** Playback in the model's or staged scene's own time domain. */
export type IAutoMovieExportEvaluation =
  | IAutoMovieExportRest
  | IAutoMovieExportSnapshot
  | IAutoMovieExportClips;
