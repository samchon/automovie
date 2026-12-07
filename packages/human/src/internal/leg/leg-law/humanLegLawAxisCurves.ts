import { AutoMovieEngineNaturalSpline } from "@automovie/engine";
import type { IAutoMovieNaturalCubicSpline } from "@automovie/interface";

import { HUMAN_LEG_PRIOR_PRIOR } from "../leg-prior/HUMAN_LEG_PRIOR_PRIOR";

/** The axis's lateral curves, one per term of the prior's line. */
export function humanLegLawAxisCurves(): IAutoMovieNaturalCubicSpline[] {
  return [
    HUMAN_LEG_PRIOR_PRIOR.lateral.offset,
    HUMAN_LEG_PRIOR_PRIOR.lateral.leg,
    HUMAN_LEG_PRIOR_PRIOR.lateral.hip,
    HUMAN_LEG_PRIOR_PRIOR.lateral.sex,
  ].map(
    (values: readonly number[]): IAutoMovieNaturalCubicSpline =>
      AutoMovieEngineNaturalSpline.create(
        HUMAN_LEG_PRIOR_PRIOR.stations,
        values,
      ),
  );
}
