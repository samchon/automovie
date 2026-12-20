import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { exposure } from "../camera/exposure";
import { placeCamera } from "../camera/placeCamera";
import { projection } from "../camera/projection";
import { sweepCamera } from "../camera/sweepCamera";
import { certifyFixedCamera } from "../inspection/certifyFixedCamera";
import { registerFilm } from "./registerFilm";

export function filmQueries(registry: IAutoMovieCompilerRegistry): {
  projection: ReturnType<typeof registerFilm<Parameters<typeof projection>[0], ReturnType<typeof projection>>>;
  exposure: ReturnType<typeof registerFilm<Parameters<typeof exposure>[0], ReturnType<typeof exposure>>>;
  placement: ReturnType<typeof registerFilm<Parameters<typeof placeCamera>[0], ReturnType<typeof placeCamera>>>;
  push: ReturnType<typeof registerFilm<Parameters<typeof sweepCamera>[0], ReturnType<typeof sweepCamera>>>;
  check: ReturnType<typeof registerFilm<Parameters<typeof sweepCamera>[0], ReturnType<typeof sweepCamera>>>;
  continuous: ReturnType<typeof registerFilm<Parameters<typeof certifyFixedCamera>[0], ReturnType<typeof certifyFixedCamera>>>;
} {
  return {
    projection: registerFilm(registry, "film.projection", projection),
    exposure: registerFilm(registry, "film.exposure", exposure),
    placement: registerFilm(registry, "film.frame", placeCamera),
    push: registerFilm(registry, "film.push", sweepCamera),
    check: registerFilm(registry, "film.check", sweepCamera),
    continuous: registerFilm(registry, "film.continuous", certifyFixedCamera),
  };
}
