import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRope,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "./planHumanAction";
import { prepareHumanPlan } from "./prepareHumanPlan";
import { ropeSwing } from "../human-reaction/fall/stunt-fall-pose/ropeSwing";
import { upright as ropeSupportUpright } from "../rope/rope-support/upright";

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
): IAutoMovieMotionHumanPrepared {
  const p: IAutoMovieMotionHumanRope.IParams = context.params;
  switch (p.kind) {
    case "climb":
    case "descend":
      return ropeSupportUpright(context, p);
    case "traverse":
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        ...AutoMovieMotionHumanBase.prepareRopeTraverse(context, p),
        yields: [],
        parts: [],
      });
    case "swing": {
      const plan = ropeSwing(context, p);
      const phases = AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "swing", length: plan.end, fixed: true, event: false }],
      });
      return AutoMovieMotionHumanAuthoring.prepare(context, {
        yields: plan.yields ?? [],
        phases,
        base: prepareHumanPlan(planHumanAction(plan, context)),
        parts: [],
      });
    }
  }
}
