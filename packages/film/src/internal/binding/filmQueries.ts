import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { AutoMovieFilmCamera } from "../../services/AutoMovieFilmCamera";
import { registerFilm } from "./registerFilm";

const { projection, exposure, frame } = AutoMovieFilmCamera;

export function filmQueries(registry: IAutoMovieCompilerRegistry): {
  projection: ReturnType<typeof registerFilm<Parameters<typeof projection>[0], ReturnType<typeof projection>>>;
  exposure: ReturnType<typeof registerFilm<Parameters<typeof exposure>[0], ReturnType<typeof exposure>>>;
  placement: ReturnType<typeof registerFilm<Parameters<typeof frame>[0], ReturnType<typeof frame>>>;
} {
  return {
    projection: registerFilm(registry, "film.projection", projection),
    exposure: registerFilm(registry, "film.exposure", exposure),
    placement: registerFilm(registry, "film.frame", frame),
  };
}
