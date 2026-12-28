import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { preparePlayback } from "./preparePlayback";

export function playback(
  clock: IAutoMovieCompilerFilm.ITransport,
  elapsed: number,
): ReturnType<IAutoMovieCompilerFilm["playback"]> {
  return preparePlayback(clock)(elapsed);
}
