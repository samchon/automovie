import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import type { AutoMovieEnginePhysicalProjectile } from "../../physics/AutoMovieEnginePhysicalProjectile";

export function refusePlaneContact(
  type: AutoMovieEnginePhysicalProjectile.PlaneContactRefusal,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProjectile.PlaneContactRefusal> {
  return { success: false, type, axis, value, feasible: null, fix };
}
