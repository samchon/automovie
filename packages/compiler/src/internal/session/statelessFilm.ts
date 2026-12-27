import { AutoMovieFilmOperations } from "@automovie/film";
import type { IAutoMovieCompilerFilm } from "@automovie/interface";

/**
 * Return the pure stateless film transport helpers (`clock`, `playback`, `audioStarts`)
 * without opening a compiler session or registering film queries.
 */
export function statelessFilm(): Pick<
  IAutoMovieCompilerFilm,
  "clock" | "playback" | "audioStarts"
> {
  return AutoMovieFilmOperations.transport();
}
