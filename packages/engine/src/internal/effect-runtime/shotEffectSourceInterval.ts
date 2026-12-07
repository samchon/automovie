import type {
  IAutoMovieProductionFrameRate,
  IAutoMovieShotEffect,
} from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import type { IShotEffectSourceInterval } from "./IShotEffectSourceInterval";
import { firstFrameAtOrAfter } from "./firstFrameAtOrAfter";

/** Convert one effect's second interval to the source frames it owns. */
export function shotEffectSourceInterval(
  effect: IAutoMovieShotEffect,
  shot: string,
  frameRate: IAutoMovieProductionFrameRate,
): IShotEffectSourceInterval {
  const startFrame: number | null =
    effect.start >= 0 ? firstFrameAtOrAfter(effect.start, frameRate) : null;
  const endFrame: number | null =
    effect.end > effect.start
      ? firstFrameAtOrAfter(effect.end, frameRate)
      : null;
  if (startFrame === null || endFrame === null)
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-input-invalid",
      `Shot effect cue "${effect.id}" on shot "${shot}" has an invalid or unrepresentable second interval ${effect.start}..${effect.end}.`,
    );
  return { effect, startFrame, endFrame };
}
