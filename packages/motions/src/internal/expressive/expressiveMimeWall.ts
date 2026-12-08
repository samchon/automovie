import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../authoring/index";
import type { AutoMovieMotionHumanExpressive } from "../../expressive/AutoMovieMotionHumanExpressive";
import { recoveryCuts } from "./recoveryCuts";

/**
 * Place one flat palm against an imaginary wall, pause and withdraw.
 */
export function expressiveMimeWall(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IMimeWall>,
): IAutoMovieMotionHumanPrepared {
  const { side, wall, approach, hold, recover } = context.params;
  AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  const phases: IAutoMovieMotionHumanPhases<
    "approach" | "wallTouched" | "wallReleased" | "start" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approach, fixed: true, event: false },
      { name: "wallTouched", length: hold, fixed: true },
      { name: "wallReleased", length: recover, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        shape: "flat",
        recourse: [],
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: wall,
              align: "contact",
              freedom: {
                type: "slab",
                normal: { x: 0, y: 1, z: 0 },
                of: wall,
              },
            },
            start: "wallTouched",
            end: "wallReleased",
            touch: true,
          },
        ],
        back: "end",
      }),
    ],
    family: "mimeWall",
    decisive: "wallTouched",
    interrupts: recoveryCuts("wallReleased"),
  });
}
