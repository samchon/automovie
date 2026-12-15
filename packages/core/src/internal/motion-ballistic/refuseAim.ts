import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

export function refuseAim(
  type: AutoMovieCoreMotionBallistic.AimRefusal,
  value: number,
  fix: string,
): IKernelRefusal<AutoMovieCoreMotionBallistic.AimRefusal> {
  return { success: false, type, axis: type, value, feasible: null, fix };
}
