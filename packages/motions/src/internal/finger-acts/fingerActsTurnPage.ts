import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { recoveredCuts } from "./recoveredCuts";

/**
 * Pinch and turn one articulated page of a supported book.
 */
export function fingerActsTurnPage(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanFingerActs.ITurnPage>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { book, side, angle, approach, turn, recover }: AutoMovieMotionHumanFingerActs.ITurnPage =
    context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"approach" | "pageHeld" | "pageTurned">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "pageHeld", length: turn, fixed: true },
        { name: "pageTurned", length: recover, fixed: true },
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
        AutoMovieMotionHumanGrip.drive(context, {
          phases,
          target: { type: "site", entity: book, site: "page-edge" },
          effector: { type: "hand", side, surface: "grip" },
          mechanism: { type: "swing", angle },
          time: "pageHeld",
          holdEnd: "pageTurned",
          end: "end",
        }),
      ],
      family: "turnPage",
      decisive: "pageTurned",
      interrupts: recoveredCuts("pageTurned"),
    },
  );
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
