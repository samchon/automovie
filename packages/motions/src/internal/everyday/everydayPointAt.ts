import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";

/**
 * Point at a target and return the arm to entry.
 */
export function everydayPointAt(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.IPointAt>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { side, target, approach, recovery }: AutoMovieMotionHumanEveryday.IPointAt = context.params;
  const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side, axis: "side" },
  );
  if (!free.success) return free;
  const approachTime: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "approach",
    approach,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "s",
    },
  );
  if (!approachTime.success) return approachTime;
  const recoveryTime: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "recovery",
    recovery,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      open: "minimum",
      unit: "s",
    },
  );
  if (!recoveryTime.success) return recoveryTime;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "point">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "approach",
          length: approachTime.value,
          fixed: true,
          event: false,
        },
        {
          name: "point",
          length: recoveryTime.value,
          fixed: true,
          event: false,
        },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "point" | "end"> = clock.value;
  return withContactWarnings(
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanReach.point(context, {
          phases,
          side,
          target,
          times: { point: "point", relax: "end" },
        }),
      ],
      decisive: "point",
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: "relax", end: 1 } }],
      }),
    }),
    clock,
  );
}
