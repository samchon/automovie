import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPresentHand,
} from "@automovie/interface";

import { PRESENT_HAND } from "./PRESENT_HAND";
import { INWARD } from "./present-hand/INWARD";

/**
 * Hold the palm out, facing down with the fingers forward, at the elbow's
 * height of a hanging upper arm and the forearm's length ahead.
 */
export function presentHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPresentHand>,
): ReturnType<typeof PRESENT_HAND> {
  const { hold, side = "left" }: IAutoMovieMotionHumanPresentHand =
    context.params;
  const left: boolean = side === "left";
  const presented: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { shares: { shoulderHalfWidth: left ? INWARD : -INWARD } },
      y: {
        from: { type: "link", link: left ? "leftUpperArm" : "rightUpperArm" },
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
      limb: left ? "leftArm" : "rightArm",
      side,
      target: presented.target,
      effector: presented.effector,
    },
  };
  return PRESENT_HAND(context, {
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
          side,
          stages: [
            { type: "goal", goal: presented, start: "ready", end: "relax" },
          ],
          back: "end",
          elbow: { type: "preset", preset: "hang" },
          recourse: [],
        },
      },
    ],
  });
}
