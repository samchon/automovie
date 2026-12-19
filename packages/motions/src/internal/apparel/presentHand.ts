import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPresentHand,
} from "@automovie/interface";

import { bindBySide } from "../layered-action/bindBySide";
import { PRESENT_HAND } from "./PRESENT_HAND";
import { INWARD } from "./present-hand/INWARD";
import type { PresentHandPhase } from "./present-hand/PresentHandPhase";

/**
 * Hold the palm out, facing down with the fingers forward, at the elbow's
 * height of a hanging upper arm and the forearm's length ahead.
 */
export function presentHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPresentHand>,
): ReturnType<typeof PRESENT_HAND> {
  const { hold, side }: IAutoMovieMotionHumanPresentHand = context.params;
  return PRESENT_HAND(
    context,
    // The hand a ring goes on: the one that is not the dominant hand.
    bindBySide<PresentHandPhase>(
      side ?? { type: "dominant", limb: "hand", other: true },
      (on: AutoMovieHumanSide) => {
        const presented: IAutoMovieMotionHumanEffectorGoal = {
          effector: { type: "hand", side: on, surface: "palm" },
          target: {
            type: "proportional",
            of: { type: "root" },
            axes: "heading",
            x: { shares: { shoulderHalfWidth: on === "left" ? INWARD : -INWARD } },
            y: {
              from: { type: "link", link: `${on}UpperArm` },
              shares: { upperArm: -1 },
            },
            z: { shares: { forearm: 1, hand: 0.5 } },
            facing: { z: { x: 0, y: 0, z: 1 }, y: { x: 0, y: -1, z: 0 } },
          },
          align: "frame",
          track: "frozen",
        };
        const travel: IAutoMovieMotionHumanPhases.Length = {
          type: "transport",
          reach: {
            type: "effector",
            limb: `${on}Arm`,
            side: on,
            target: presented.target,
            effector: presented.effector,
          },
        };
        return {
          timing: {
            phases: [
              { name: "approach", length: travel, event: false },
              { name: "ready", length: hold, fixed: true },
              { name: "relax", length: travel },
            ],
          },
          operands: [
            {
              type: "reachArm",
              props: {
                side: on,
                stages: [
                  { type: "goal", goal: presented, start: "ready", end: "relax" },
                ],
                back: "end",
                elbow: { type: "preset", preset: "hang" },
                recourse: [],
              },
            },
          ],
        };
      },
    ),
  );
}
