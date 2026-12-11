import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";

/** Require one of the authored bases at entry. */
export function requireHumanEntryBase(
  context: IAutoMovieMotionHumanActionContext,
  kinds: readonly IAutoMovieMotionHumanBase.Kind[],
): IAutoMovieMotionHumanBase {
  return requireHumanValidation(admitHumanEntryBase(context, kinds));
}

/** Admit the displayed entry against the authored base alternatives. */
export function admitHumanEntryBase(
  context: IAutoMovieMotionHumanActionContext,
  kinds: readonly IAutoMovieMotionHumanBase.Kind[],
): IAutoMovieResult<IAutoMovieMotionHumanBase, IAutoMovieMotionError, null> {
  const entered: IAutoMovieMotionHumanBase = context.entry.base;
  if (kinds.includes(entered.kind)) return { success: true, value: entered };
  return refuseHumanMotion({
    kind: "base",
    axis: "base",
    value: entered.kind,
    feasible: { kind: "alternatives", values: kinds },
    reason: `the act starts ${kinds.join(" or ")}, and the body enters it ${entered.kind}`,
    fix: `end the preceding action ${kinds.join(" or ")}`,
  }, context.offset, context.entry.posture.root);
}
