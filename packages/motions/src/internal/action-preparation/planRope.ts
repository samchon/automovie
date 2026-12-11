import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRope,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { ropeSwing } from "../human-reaction/fall/stunt-fall-pose/ropeSwing";
import { upright as ropeSupportUpright } from "../rope/rope-support/upright";
import { planHumanAction } from "./planHumanAction";
import { prepareHumanPlan } from "./prepareHumanPlan";

/**
 * Prepare a rope crossing by its kind: a climb or a descent of an upright rope, a
 * traverse of a level one, or a swing to a landing.
 * Parameter context: The action's context.
 * Returns: The prepared crossing.
 * From the selected crossing when the rope cannot carry
 * it.
 */
export function planRope(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanRope.IParams = context.params;
  switch (p.kind) {
    case "climb":
    case "descend":
      return ropeSupportUpright(context, p);
    case "traverse": {
      const course = AutoMovieMotionHumanBase.prepareRopeTraverse(context, p);
      const placed = course.value;
      if (placed === null) return noHumanMotionValue(course);
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases: placed.phases,
        base: { ...course, value: placed.base },
        yields: [],
        parts: [],
      });
    }
    case "swing": {
      const planned = readHumanValidation(context, () => ropeSwing(context, p));
      if (!planned.success) return planned;
      const plan = planned.value;
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "swing", length: plan.end, fixed: true, event: false }],
      });
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        yields: plan.yields ?? [],
        phases,
        base: prepareHumanPlan(planHumanAction(plan, context)),
        parts: [],
      });
    }
  }
}
