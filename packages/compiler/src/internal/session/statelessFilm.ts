import { AutoMovieFilmOperations } from "@automovie/film";

/**
 * Return the operations of film that read their input alone, without opening a compiler
 * session or registering film queries.
 */
export function statelessFilm(): ReturnType<typeof AutoMovieFilmOperations.stateless> {
  return AutoMovieFilmOperations.stateless();
}
