import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
} from "@automovie/interface";

import { installFilm } from "../internal/binding/installFilm";
import { filmTransport } from "../internal/transport/filmTransport";
import { statelessFilm } from "../internal/transport/statelessFilm";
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
   * Stateless frame clock, inspection helpers, playback transport, audio cue
   * scheduling and delivery planning operations that read no compiler session
   * or declaration state.
   */
  export function transport(): ReturnType<typeof filmTransport> {
    return filmTransport();
  }

  /**
   * Complete stateless film surface including retained-production `schedule`
   * and `events`, for callers that never open a compiler session.
   */
  export function stateless(): ReturnType<typeof statelessFilm> {
    return statelessFilm();
  }
}
