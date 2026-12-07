import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { handToFace } from "../held-prop/handToFace";
import { prepareHumanAuthoring } from "../part-composition/prepareHumanAuthoring";

/** Read the left wrist at `atWatch` and bring it back after the hold. */
export function checkWatch(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "hand" });
  const motion: IHumanPlan = planHumanAction(
    handToFace.plan({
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
    }),
    context,
  );
  return prepareHumanAuthoring(context, {
    phases: { end: motion.end, events: () => [] },
    base: prepareHumanPlan(motion),
    parts: [],
    decisive: "atWatch",
    interrupts: handToFace.interrupts,
    overlay: handToFace.overlay,
  });
}
