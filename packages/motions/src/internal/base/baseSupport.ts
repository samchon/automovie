import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepareHumanKeyedSupport } from "../locomotion/prepareHumanKeyedSupport";
import { supportBalance } from "../locomotion/supportBalance";
import { planSupport } from "../support-contacts/planSupport";

/**
 * Prepare a support part: authored stances planned, rebased and balanced, or a
 * keyed support.
 */
export function baseSupport<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISupport<Instant> | IAutoMovieMotionHumanBase.ISupportStances,
): IAutoMovieMotionHumanPreparedPart | (IAutoMovieMotionHumanPreparedPart & { end: number }) {
  if ("stances" in props) {
    const { ends, balance, eventsOf, ...params } = props;
    const plan: IAutoMovieMotionHumanActionPlan = planSupport(
      { ...context, params },
      undefined,
      false,
      eventsOf,
    );
    const based: IAutoMovieMotionHumanActionPlan =
      ends === undefined ? plan : { ...plan, base: ends };
    const balanced: IAutoMovieMotionHumanActionPlan = balance === undefined
      ? based
      : supportBalance({ ...context, params: { balance } }, based);
    const motion: IHumanPlan = planHumanAction(balanced, context);
    return { ...prepareHumanPlan(motion), end: motion.end };
  }
  return prepareHumanKeyedSupport(context, props);
}
