import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { canonicalProductionFrameRate } from "../production-clock/canonicalProductionFrameRate";

export function productionFilmEffectFrameRate(
  frameRate: number | IAutoMovieProductionFrameRate,
  code: "film-effect-input-invalid" | "film-effect-runtime-invalid",
): IAutoMovieProductionFrameRate {
  try {
    return canonicalProductionFrameRate(frameRate);
  } catch {
    throw new AutoMovieEngineFilmEffectRuntimeError(
      code,
      "Film effect frame rate must be a positive exact rational identity.",
    );
  }
}
