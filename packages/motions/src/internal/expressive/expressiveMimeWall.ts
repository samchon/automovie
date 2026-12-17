import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareMimeWall } from "./prepareMimeWall";
import { recoveryCuts } from "./recoveryCuts";

/**
 * Place one flat palm against an imaginary wall, pause and withdraw.
 */
export function expressiveMimeWall(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanExpressive.IMimeWall>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { side, wall, approach, hold, recover } = context.params;
  const hand: ReturnType<typeof admitHumanEntryFreeHand> =
    admitHumanEntryFreeHand(context, { side, axis: "side" });
  if (!hand.success) return hand;
  return withContactWarnings(
    prepareMimeWall(context, {
      lengths: { approach, wallTouched: hold, wallReleased: recover },
      operands: [
        {
          type: "reachArm",
          props: {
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
          },
        },
      ],
      get interrupts(): ReturnType<typeof recoveryCuts> {
        return recoveryCuts("wallReleased");
      },
    }),
    hand,
  );
}
