import type { IAutoMovieEngineMotionRetargetChains as Chains } from "../../motion/IAutoMovieEngineMotionRetargetChains";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";

export function refusal(
  type: Chains.RefusalKind,
  axis: string,
  fix: string,
): IAutoMovieEngineRefusal<Chains.RefusalKind> {
  return { success: false, type, axis, value: 0, feasible: null, fix };
}
