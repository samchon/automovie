import type { IAutoMovieFilmFrameClock } from "@automovie/interface";

let cached: Promise<IAutoMovieFilmFrameClock> | undefined;

/**
 * Obtain the stateless compiler film frame clock once per process so host
 * delivery decoding and review helpers never allocate a full compiler session
 * per call.
 */
export function sharedFilmFrameClock(): Promise<IAutoMovieFilmFrameClock> {
  return (cached ??= import("@automovie/compiler").then(
    ({ AutoMovieCompiler }): IAutoMovieFilmFrameClock => {
      const compiler = new AutoMovieCompiler();
      const clock: IAutoMovieFilmFrameClock = compiler.film.clock;
      compiler.close();
      return clock;
    },
  ));
}
