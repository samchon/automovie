import type { IAutoMovieSweep } from "@automovie/interface";

import { prepareSweepFeature } from "./prepareSweepFeature";
import type {
  IAutoMovieCompileSweepFeatureOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepFeatureOutput";
import type { IAutoMovieCompileSweepFeature } from "../../geometry/sweep/IAutoMovieCompileSweepFeature";

/** Compile a sweep feature's smooth path and radial displacement. */
export function compileSweepFeature(
  feature: IAutoMovieSweep.IFeature,
  scale: IAutoMovieCompileSweepFeature.IScale,
): IAutoMovieCompileSweepFeatureOutput {
  return prepareSweepFeature(feature, scale);
}
