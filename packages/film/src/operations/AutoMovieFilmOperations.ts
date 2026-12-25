import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import { installFilm } from "../internal/binding/installFilm";
import { AutoMovieFilmFrameClock } from "./AutoMovieFilmFrameClock";

/** Install the film query family in one compiler database. */
export namespace AutoMovieFilmOperations {
  /** Bind each operation to the selected source revision and its lower services. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm {
    return installFilm(registry, new AutoMovieFilmFrameClock());
  }
}
