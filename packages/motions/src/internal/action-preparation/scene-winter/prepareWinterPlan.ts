import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IHumanPlan } from "../IHumanPlan";
import { prepareActionSummary } from "../prepareActionSummary";
import { prepareHumanPlan } from "../prepareHumanPlan";
import { readHumanActionPlan } from "../readHumanActionPlan";

/** Prepare a winter travel plan as a one-phase action, with an optional event. */
export function prepareWinterPlan(
  context: IAutoMovieMotionHumanActionContext,
  law: Pick<IAutoMovieMotionHumanActionLaw, "interrupts" | "yields">,
  plan: IAutoMovieMotionHumanActionPlan,
  event?: { name: string; time: number },
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const placed: ReturnType<typeof readHumanActionPlan> = readHumanActionPlan(
    plan,
    context,
  );
  if (placed.value === null) return noHumanMotionValue(placed);
  const motion: IHumanPlan = placed.value;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"travel">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "travel", length: motion.end, fixed: true, event: false },
      ],
    });
  if (!clock.success) return withContactWarnings({
    ...clock, errors: placed.success ? clock.errors : [...placed.errors, ...clock.errors],
  }, placed);
  const yields: IAutoMovieMotionHumanActionPlan["yields"] = plan.yields ?? law.yields;
  return prepareActionSummary(context, {
    summaries: [{ ...clock.value, events: (): [] => [] }],
    parts: [{
      ...placed,
      warnings: [...(placed.warnings ?? []), ...(clock.warnings ?? [])],
      value: prepareHumanPlan(
        !placed.success || event === undefined
          ? motion
          : {
              ...motion,
              events: [...motion.events, { name: event.name, time: event.time }],
            },
      ),
    }],
    tails: [[]],
    interrupts: law.interrupts,
    ...(!placed.success || plan.contact === undefined ? {} : { decisive: plan.contact }),
    ...(yields === undefined ? {} : { yields }),
  });
}
