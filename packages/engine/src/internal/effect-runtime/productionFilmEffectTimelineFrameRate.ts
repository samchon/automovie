import type {
  IAutoMovieFilmTimeline,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { resolveProductionFrameRate } from "../production-clock/resolveProductionFrameRate";

export function productionFilmEffectTimelineFrameRate(
  timeline: Pick<IAutoMovieFilmTimeline, "fps" | "frameRate">,
): IAutoMovieProductionFrameRate {
  try {
    return resolveProductionFrameRate(timeline);
  } catch {
    throw new AutoMovieEngineFilmEffectRuntimeError(
      "film-effect-input-invalid",
      "Film effect timeline frame rate must be a consistent positive exact rational identity.",
    );
  }
}
