import type { IAutoMovieCoreMotionRetargetChains as Chains } from "../../motion/retarget/IAutoMovieCoreMotionRetargetChains";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";

export function refusal(
  type: Chains.RefusalKind,
  axis: string,
  fix: string,
): IKernelRefusal<Chains.RefusalKind> {
  return { success: false, type, axis, value: 0, feasible: null, fix };
}
