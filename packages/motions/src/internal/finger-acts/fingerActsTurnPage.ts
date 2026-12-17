import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanFingerActs } from "../../templates/interaction/handling/AutoMovieMotionHumanFingerActs";
import { preparePageDrive } from "./preparePageDrive";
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
  const prepared: ReturnType<typeof preparePageDrive> = preparePageDrive(
    context,
    {
      clocks: [clock.value],
      operands: [
        {
          type: "gripDrive",
          props: {
            target: { type: "site", entity: book, site: "page-edge" },
            effector: { type: "hand", side, surface: "grip" },
            mechanism: { type: "swing", angle },
            time: "pageHeld",
            holdEnd: "pageTurned",
            end: "end",
          },
        },
      ],
      get interrupts(): ReturnType<typeof recoveredCuts> {
        return recoveredCuts("pageTurned");
      },
    },
  );
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
