import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { admitHumanEntryFreeHand } from "../action-entry/requireHumanEntryFreeHand";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { handToFace } from "../held-prop/handToFace";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { prepareHumanAuthoringResult } from "../part-composition/prepareHumanAuthoring";

/** Read the left wrist at `atWatch` and bring it back after the hold. */
export function checkWatch(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof prepareHumanAuthoringResult> {
  const hand = admitHumanEntryFreeHand(context, { side: "left", axis: "hand" });
  if (!hand.success) return hand;
  const task = handToFace.plan({
      ...context,
      params: {
        hand: "left",
        kind: {
          type: "row",
          row: {
            region: null,
            effector: {
              surface: "wrist",
              shape: "relaxed",
              facing: "palm",
              along: "fingers",
            },
            kind: "hold",
            count: 1,
            hold: 1.5,
            tangent: "across",
            head: 20,
            at: "atWatch",
          },
        },
      },
    });
  if (task.value === null) return noHumanMotionValue(task);
  const motion: IHumanPlan = planHumanAction(task.value, context);
  return prepareHumanAuthoringResult(context, {
    phases: { end: motion.end, events: () => [] },
    base: { ...task, value: prepareHumanPlan(motion) },
    parts: [],
    decisive: "atWatch",
    interrupts: handToFace.interrupts,
    overlay: handToFace.overlay,
  });
}
