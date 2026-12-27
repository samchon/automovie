import { AutoMovieFilmOperations } from "@automovie/film";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/**
 * Return the operations of film that read their input alone, without opening a compiler
 * session or registering film queries.
 */
export function statelessFilm(): Pick<
  IAutoMovieCompilerFilm,
  | "clock"
  | "playback"
  | "audioStarts"
  | "createLoudnessMeter"
  | "lipSyncLimits"
  | "simplifySurfaceMotion"
  | "placeSurfaceSwitch"
  | "holdDeliveryClip"
  | "shareSurfaceTolerance"
> {
  return AutoMovieFilmOperations.transport();
}
