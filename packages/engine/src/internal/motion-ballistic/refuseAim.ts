import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

export function refuseAim(
  type: AutoMovieEngineMotionBallistic.AimRefusal,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<AutoMovieEngineMotionBallistic.AimRefusal> {
  return { success: false, type, axis: type, value, feasible: null, fix };
}
