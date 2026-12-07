import type {
  IAutoMovieCompileSweepFeature,
  IAutoMovieCompileSweepFeatureOutput,
  IAutoMovieSweep,
} from "@automovie/interface";

import { prepareSweepFeature } from "./prepareSweepFeature";

/** Compile a sweep feature's smooth path and radial displacement. */
export function compileSweepFeature(
  feature: IAutoMovieSweep.IFeature,
  scale: IAutoMovieCompileSweepFeature.IScale,
): IAutoMovieCompileSweepFeatureOutput {
  return prepareSweepFeature(feature, scale);
}
