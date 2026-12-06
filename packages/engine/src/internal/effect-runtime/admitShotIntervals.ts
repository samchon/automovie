import type { IAutoMovieShotEffectFilmInterval } from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";

/** Validate every shot interval, kept in input order. */
export function admitShotIntervals(
  intervals: readonly IAutoMovieShotEffectFilmInterval[],
): readonly IAutoMovieShotEffectFilmInterval[] {
  for (const interval of intervals) {
    if (interval.startFrame < 0 || interval.endFrame <= interval.startFrame)
      throw new AutoMovieEngineFilmEffectRuntimeError(
        "film-effect-input-invalid",
        `Shot effect cue "${interval.cue}" has an invalid film-frame interval.`,
      );
  }
  return intervals;
}
