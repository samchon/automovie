import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRope,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { ropeSwing } from "../human-reaction/fall/stunt-fall-pose/ropeSwing";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { upright as ropeSupportUpright } from "../rope/rope-support/upright";
import { prepareHumanPlan } from "./prepareHumanPlan";
import { readHumanActionPlan } from "./readHumanActionPlan";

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
      const planned: ReturnType<typeof ropeSwing> = ropeSwing(context, p);
      if (!planned.success) return planned;
      const plan: typeof planned.value = planned.value;
      const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"swing">> = AutoMovieMotionHumanPhases.sequenceResult(
        context,
        {
          phases: [
            { name: "swing", length: plan.end, fixed: true, event: false },
          ],
        },
      );
      if (!clock.success) return { ...clock, warnings: [...(planned.warnings ?? []), ...(clock.warnings ?? [])] };
      const placed: ReturnType<typeof readHumanActionPlan> = readHumanActionPlan(
        plan,
        context,
      );
      const warnings: readonly IAutoMovieMotionError[] = [
        ...(planned.warnings ?? []),
        ...(clock.warnings ?? []),
        ...(placed.warnings ?? []),
      ];
      if (placed.value === null) return { ...noHumanMotionValue(placed), warnings };
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        yields: plan.yields ?? [],
        phases: clock.value,
        base: { ...placed, value: prepareHumanPlan(placed.value), warnings },
        parts: [],
      });
    }
  }
}
