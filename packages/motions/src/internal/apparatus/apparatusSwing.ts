import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPartSwing,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { prepareSwing } from "./prepareSwing";

/**
 * Swing beneath stationary horizontal grips and keep holding them.
 */
export function apparatusSwing(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ISwing>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { seconds, amplitude, grips }: AutoMovieMotionHumanApparatus.ISwing = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"swing">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [{ name: "swing", length: seconds, fixed: true, event: false }],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "swing" | "end"> = clock.value;
  const result: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = prepareSwing(context, {
    clocks: [phases],
    operands: [
      {
        type: "swing",
        get props(): IAutoMovieMotionHumanPartSwing<"start" | "swing" | "end">["props"] {
          return {
            start: "start",
            end: "end",
            amplitude,
            holds: grips.map(
              ({ side, target }): IAutoMovieMotionHumanBase.IHold => ({
                effector: { type: "hand", side },
                target,
                kind: "grip",
              }),
            ),
          };
        },
      } satisfies IAutoMovieMotionHumanPartSwing<"start" | "swing" | "end">,
    ],
  });
  return clock.warnings === undefined
    ? result
    : { ...result, warnings: [...clock.warnings, ...(result.warnings ?? [])] };
}
