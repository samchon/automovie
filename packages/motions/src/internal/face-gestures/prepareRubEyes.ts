import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { handToFace } from "../held-prop/handToFace";
import { prepareHumanAuthoring } from "../part-composition/prepareHumanAuthoring";

/** Rub across the nose bridge twice, then hold and release the fingertip. */
export function prepareRubEyes(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const motion = planHumanAction(
    handToFace.plan({
      ...context,
      params: {
        kind: {
          type: "row",
          row: {
            region: "noseBridge",
            effector: { surface: "indexTip", shape: "point" },
            kind: "rub",
            count: 2,
            hold: 0.2,
            tangent: "across",
            head: 10,
            at: "atEyes",
          },
        },
      },
    }),
    context,
  );
  return prepareHumanAuthoring(context, {
    phases: { end: motion.end, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    decisive: "atEyes",
    interrupts: handToFace.interrupts,
    overlay: handToFace.overlay,
  });
}
