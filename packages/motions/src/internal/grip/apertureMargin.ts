import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

import { PREHENSION_APERTURE_INTERCEPT } from "../prehension/PREHENSION_APERTURE_INTERCEPT";

/**
 * The peak grip aperture's safety margin over the slope's share of the
 * grasped width, metres, a novice's wider: the elite end is the cited
 * regression's intercept as `HumanPrehension.APERTURE_INTERCEPT` carries it,
 * read on the `path` axis with a trial-to-trial scatter. Built when a grasp
 * reads it, never at module load, so the module's place in an import cycle
 * cannot read the intercept before its own module has run.
 */
export function apertureMargin(): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: "grip.aperture",
    novice: 0.035,
    elite: PREHENSION_APERTURE_INTERCEPT,
    unit: "m",
    source: {
      type: "provisional",
      missing:
        "the peak grip aperture's safety margin by proficiency (wider in children and under uncertainty, Kuhtz-Buschbeck et al. 1998; Wing, Turton and Fraser 1986)",
    },
    axis: "path",
    scatter: [0.1, 0.05],
  };
}
