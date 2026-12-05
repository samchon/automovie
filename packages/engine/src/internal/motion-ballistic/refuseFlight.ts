import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

export function refuseFlight(
  type: AutoMovieEngineMotionBallistic.FlightLegRefusal,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<AutoMovieEngineMotionBallistic.FlightLegRefusal> {
  return { success: false, type, axis, value, feasible: null, fix };
}
