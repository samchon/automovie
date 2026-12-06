import type { AutoMovieEngineWaterSurface } from "../../fluid/AutoMovieEngineWaterSurface";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

/** Build a water surface refusal; the feasible range defaults to none. */
export function refuseWaterSurface(
  type: AutoMovieEngineWaterSurface.RefusalKind,
  axis: string,
  value: number,
  fix: string,
  feasible: IAutoMovieEngineRefusal["feasible"] = null,
): IAutoMovieEngineRefusal<AutoMovieEngineWaterSurface.RefusalKind> {
  return { success: false, type, axis, value, feasible, fix };
}
