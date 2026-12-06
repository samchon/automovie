import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

export function refuseAim(
  type: AutoMovieEngineMotionBallistic.AimRefusal,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<AutoMovieEngineMotionBallistic.AimRefusal> {
  return { success: false, type, axis: type, value, feasible: null, fix };
}
