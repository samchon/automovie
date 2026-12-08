import {
  IAutoMovieProductionFrameRate,
  IAutoMovieResolveProductionFrameRate,
  type IAutoMovieProductionRenderFrame,
  type IAutoMovieProductionRenderLayer,
} from "@automovie/interface";

import { resolveProductionFrameRate } from "./resolveProductionFrameRate";

/**
 * Stamp layers with independently computed binary64 time at the rational rate.
 */
export function frame(
  timeline: IAutoMovieResolveProductionFrameRate.IProps,
  globalFrame: number,
  layers: IAutoMovieProductionRenderLayer[],
): IAutoMovieProductionRenderFrame {
  const frameRate: IAutoMovieProductionFrameRate =
    resolveProductionFrameRate(timeline);
  return {
    globalFrame,
    timelineFrame: globalFrame,
    timeSeconds: (globalFrame * frameRate.denominator) / frameRate.numerator,
    layers,
  };
}
