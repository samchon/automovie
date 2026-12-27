import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { readClock } from "../production-clock/readClock";
import { audioStarts } from "./audioStarts";
import { playback } from "./playback";

/** Stateless film clock, playback transport and audio cue scheduling operations. */
export function filmTransport(): Pick<
  IAutoMovieCompilerFilm,
  "clock" | "playback" | "audioStarts"
> {
  return {
    clock: readClock(),
    playback,
    audioStarts,
  };
}
