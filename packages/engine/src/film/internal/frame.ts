import {
  IAutoMovieFilmTimeline,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";
import type {
  IAutoMovieProductionRenderFrame,
  IAutoMovieProductionRenderLayer,
} from "@automovie/interface";
import { AutoMovieEngineFilm } from "../AutoMovieEngineFilm";

/*
 * Stamp layers with independently computed binary64 time at the rational rate.
 */
export function frame(
  timeline: IAutoMovieFilmTimeline,
  globalFrame: number,
  layers: IAutoMovieProductionRenderLayer[],
): IAutoMovieProductionRenderFrame {
  const frameRate: IAutoMovieProductionFrameRate =
    AutoMovieEngineFilm.resolveProductionFrameRate(timeline);
  return {
    globalFrame,
    timelineFrame: globalFrame,
    timeSeconds: (globalFrame * frameRate.denominator) / frameRate.numerator,
    layers,
  };
}
