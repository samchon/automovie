import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanApparatus } from "../../exercise/AutoMovieMotionHumanApparatus";

/**
 * Swing beneath stationary horizontal grips and keep holding them.
 */
export function apparatusSwing(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ISwing>,
): IAutoMovieMotionHumanPrepared {
  const { seconds, amplitude, grips }: AutoMovieMotionHumanApparatus.ISwing = context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "swing" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "swing", length: seconds, fixed: true, event: false }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.swing(context, {
      phases,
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
    }),
    parts: [],
    interrupts: {
      any: [
        {
          window: { start: 1, end: 1 },
          kind: "inertialize",
          entry: 0,
          keep: ["grip"],
        },
      ],
    },
  });
}
