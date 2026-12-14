import type { AutoMovieCoreWaterSurface } from "../../fluid/AutoMovieCoreWaterSurface";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

/** Build a water surface refusal; the feasible range defaults to none. */
export function refuseWaterSurface(
  type: AutoMovieCoreWaterSurface.RefusalKind,
  axis: string,
  value: number,
  fix: string,
  feasible: IKernelRefusal["feasible"] = null,
): IKernelRefusal<AutoMovieCoreWaterSurface.RefusalKind> {
  return { success: false, type, axis, value, feasible, fix };
}
