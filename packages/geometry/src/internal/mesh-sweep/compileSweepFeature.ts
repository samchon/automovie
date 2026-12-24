import type { IAutoMovieSweep } from "@automovie/interface";

import type { IAutoMovieCompileSweepFeature } from "../../geometry/sweep/IAutoMovieCompileSweepFeature";
import type {
  IAutoMovieCompileSweepFeatureOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepFeatureOutput";
import { prepareSweepFeature } from "./prepareSweepFeature";

/** Compile a sweep feature's smooth path and radial displacement. */
export function compileSweepFeature(
  feature: IAutoMovieSweep.IFeature,
  scale: IAutoMovieCompileSweepFeature.IScale,
): IAutoMovieCompileSweepFeatureOutput {
  return prepareSweepFeature(feature, scale);
}
