import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { placeHumanActionResult } from "../action-preparation/placeHumanActionResult";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { handToFace } from "../held-prop/handToFace";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { prepareFaceSummary } from "./prepareFaceSummary";

/** Rub across the nose bridge twice, then hold and release the fingertip. */
export function prepareRubEyes(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof prepareFaceSummary> {
  const task = handToFace.plan({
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
  });
  const placed: ReturnType<typeof placeHumanActionResult> = placeHumanActionResult(
    task,
    context,
  );
  if (placed.value === null) return noHumanMotionValue(placed);
  const motion: typeof placed.value = placed.value;
  return prepareFaceSummary(context, {
    summaries: [{ end: motion.end, events: () => [] }],
    parts: [{ ...placed, value: prepareHumanPlan(motion) }],
    decisive: "atEyes",
  });
}
