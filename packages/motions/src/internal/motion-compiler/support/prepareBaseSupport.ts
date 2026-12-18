import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "../../action-preparation/IFixedHumanHandover";
import type { IHumanPlan } from "../../action-preparation/IHumanPlan";
import { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import { prepareFixedHumanPlan } from "../../action-preparation/prepareFixedHumanPlan";
import { prepareHumanPlan } from "../../action-preparation/prepareHumanPlan";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { prepareHumanKeyedSupport } from "../../locomotion/prepareHumanKeyedSupport";
import { supportBalance } from "../../locomotion/supportBalance";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { planSupport } from "../../support-contacts/planSupport";

/**
 * Prepare a support part: authored stances planned, rebased and balanced, or a
 * keyed support.
 *
 * Foot-contact locking and pelvis placement follow Kovar, Schreiner, Gleicher
 * (2002), "Footskate Cleanup for Motion Capture Editing" (SCA), solved by
 * two-bone leg IK (`guillaumeblanc/ozz-animation` commit
 * `744eb9d99f606eda849acb0b1204f7a3dc20bca1`,
 * `src/animation/runtime/ik_two_bone_job.cc`, `IKTwoBoneJob`) and Unreal
 * `FindPelvisOffsetRangeForLimb`.
 */
export function prepareBaseSupport<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISupport<Instant> | IAutoMovieMotionHumanBase.ISupportStances,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart & { end?: number },
  IAutoMovieMotionError,
  (IAutoMovieMotionHumanPreparedPart & { end?: number }) | null
> {
  if ("stances" in props) {
    const { ends, balance, eventsOf, ...params } = props;
    const handover: IFixedHumanHandover | undefined = context.handover;
    const floor: boolean =
      params.assist === undefined && params.on === undefined && eventsOf === undefined &&
      params.stances.every(({ contacts }): boolean =>
        contacts.every(({ target }): boolean => target === undefined));
    const planned: IAutoMovieResult<ReturnType<typeof planSupport>, IAutoMovieMotionError, null> =
      readHumanValidation(context, () =>
        prepareFixedHumanPlan(
          context,
          floor ? handover?.fixed?.support : undefined,
          params.stances,
          (): ReturnType<typeof planSupport> =>
            planSupport({ ...context, params }, undefined, false, eventsOf),
        ),
      );
    if (!planned.success) return planned;
    const plan: ReturnType<typeof planSupport> = planned.value;
    if (!plan.success && plan.value === null) return { ...plan, value: null };
    const placed: ReturnType<typeof planSupport> = balance === undefined || !plan.success
      ? plan
      : withContactWarnings(
          supportBalance({ ...context, params: { balance } }, plan.value),
          plan,
        );
    const based: ReturnType<typeof planSupport> = ends === undefined || !placed.success
      ? placed
      : { ...placed, value: { ...placed.value, base: ends } };
    const result: ReturnType<typeof placeHumanActionResult> = placeHumanActionResult(
      withContactWarnings(based, planned),
      context,
    );
    if (!result.success && result.value === null)
      return { ...result, value: null };
    const motion: IHumanPlan = result.value!;
    return {
      ...result,
      value: { ...prepareHumanPlan(motion), end: motion.end },
    };
  }
  const support: IAutoMovieResult<ReturnType<typeof prepareHumanKeyedSupport<Instant>>, IAutoMovieMotionError, null> = readHumanValidation(
    context,
    () => prepareHumanKeyedSupport(context, props),
  );
  return support.success ? support.value : support;
}
