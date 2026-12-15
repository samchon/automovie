import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/**
 * Reach a fixed screen, swipe along its local X axis and withdraw.
 */
export function everydaySwipeTouchscreen(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ISwipeTouchscreen>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { prop, screen, from, to, hand = "right", duration = 0.2851, approach, withdraw }: AutoMovieMotionHumanEveryday.ISwipeTouchscreen =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "touchIn" | "touchOut" | "withdrawn">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "touchIn", length: duration, fixed: true },
        { name: "touchOut", length: withdraw, fixed: true },
        { name: "withdrawn", length: 0 },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(
    context,
    {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanTrace.swipe(context, {
          phases,
          at: ["touchIn", "touchOut"],
          travel: ["approach", "withdrawn"],
          side: hand,
          screen: { type: "site", entity: prop, site: screen },
          from,
          to,
        }),
      ],
      decisive: "touchOut",
      interrupts: defineHumanCuts({
        rows: [{ target: "any", window: { start: "withdrawn", end: 1 } }],
      }),
    },
  );
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
