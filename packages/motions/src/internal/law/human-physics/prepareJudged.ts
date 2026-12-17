import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBalance,
} from "@automovie/interface";

import type { IJudged as IHumanPhysicsJudged } from "./IJudged";
import { prepareWeightAt } from "./prepareWeightAt";

/**
 * Whether the audit judges the body's balance over an action: the span says
 * so (`IAutoMovieMotionHumanAuditMotion.ISpan.physical`), or, for a placed
 * action read as a span, its law stages a physical outcome or it applies a
 * shift.
 * Parameter span: The action as the audit reads it.
 * Returns: Whether its balance is judged at a film second.
 * As `shift` does.
 */
export function prepareJudged(
  span: IAutoMovieMotionHumanAuditMotion.ISpan,
): IHumanPhysicsJudged {
  const { entryTime, end, offset, physical: judged } = span;
  const physical: IAutoMovieMotionHumanActionPlan["physicalWindow"] =
    span.plan.physicalWindow;
  const staged: boolean = span.plan.physical === true;
  const window: IAutoMovieMotionHumanBalance.Window | undefined =
    span.plan.balanceWindow;
  const weightAt: (t: number) => number = prepareWeightAt(window ?? null);
  return {
    at: (t: number): boolean => {
      if (t < entryTime || end <= t) return false;
      if (judged !== undefined) return judged;
      const actionTime: number = t - offset;
      if (
        staged &&
        (physical === undefined ||
          (physical !== null &&
            physical.start <= actionTime &&
            actionTime < physical.end))
      )
        return true;
      return weightAt(actionTime) > 0;
    },
  };
}
