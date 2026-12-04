import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanStagger,
} from "@automovie/interface";
import { staggerRecovery } from "../staggerRecovery";
import type { IAdmittedStagger } from "../stagger-recovery/IAdmittedStagger";
import { refuseStaggerRecovery } from "../stagger-recovery/refuseStaggerRecovery";
import { planRecoveredStagger } from "./planRecoveredStagger";

/**
 * Plan a stagger.
 * Parameter context: The action's context.
 * Returns: The plan.
 * When the speed is not positive or the manner is out of
 * range.
 * `parameter` on `speed` when no `STEPS` recovery
 * steps catch the push: a fall, with the fastest push the body catches that
 * way.
 */
export function planStagger(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
): IAutoMovieMotionHumanActionPlan {
  // The push and the recovery it asks for (`staggerRecovery`); a push no
  // `STEPS` steps catch is a fall, refused with the fastest push this body
  // catches that way.
  const admitted: IAdmittedStagger = staggerRecovery(context);
  if (admitted.recovery === null)
    throw refuseStaggerRecovery(context, admitted);
  return planRecoveredStagger(context, admitted.recovery, admitted.fixed);
}
