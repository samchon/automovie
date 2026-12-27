import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import { installFilm } from "../internal/binding/installFilm";
import { filmTransport } from "../internal/transport/filmTransport";
import { AutoMovieFilmCamera } from "../services/AutoMovieFilmCamera";
import { AutoMovieFilmFrameClock } from "./AutoMovieFilmFrameClock";

/** Install the film query family in one compiler database. */
export namespace AutoMovieFilmOperations {
  /** Bind each operation to the selected source revision and its lower services. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerFilm {
    return installFilm(
      registry,
      new AutoMovieFilmFrameClock(),
      AutoMovieFilmCamera,
    );
  }

  /**
   * Stateless frame clock, playback transport and audio cue scheduling
   * operations that read no compiler session or declaration state.
   */
  export function transport(): Pick<
    IAutoMovieCompilerFilm,
    "clock" | "playback" | "audioStarts"
  > {
    return filmTransport();
  }
}
