import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { SELF_ACTION } from "./SELF_ACTION";
import { declareRaisedHand } from "./declareRaisedHand";

/**
 * Raise a fist to eye height ahead of the shoulder and drop it a fifth of the
 * arm on every beat (provisional shares).
 */
export function selfActionFistPump(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
): ReturnType<typeof SELF_ACTION> {
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    context.params.hand,
  );
  const count: number = context.params.count ?? 3;
  const top: IAutoMovieMotionHumanEffectorGoal = declareRaisedHand(
    side,
    "fist",
    "up",
    { x: 0, y: "eye", z: 0.6, outside: 0.25 },
  );
  const arm: IAutoMovieMotionHumanPartReachArm<
    "strokeStart" | "strokeEnd" | "recover" | "end"
  > = AutoMovieMotionHumanReach.arm({
    side,
    shape: "fist",
    elbow: { type: "preset", preset: "hang" },
    stages: [
      {
        type: "stroke",
        stroke: {
          type: "between",
          from: top,
          to: {
            ...top,
            target: {
              type: "proportional",
              of: top.target,
              axes: "of",
              z: { shares: { upperArm: -0.2, forearm: -0.2 } },
            },
          },
        },
        count,
        start: "strokeStart",
        end: "strokeEnd",
        events: "pump",
      },
      { type: "goal", goal: top, start: "recover" },
    ],
    back: "end",
  });
  return SELF_ACTION(context, {
    timing: {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        {
          name: "prepare",
          length: { type: "operation", operation: arm, end: "strokeStart" },
          event: false,
        },
        {
          name: "strokeStart",
          length: {
            type: "part",
            of: AutoMovieMotionHumanPhases.pause("beat"),
            share: count,
          },
        },
        {
          name: "strokeEnd",
          length: AutoMovieMotionHumanPhases.pause("brief"),
          still: true,
        },
        {
          name: "recover",
          length: { type: "operation", operation: arm, start: "recover" },
        },
      ],
    },
    groups: [[arm]],
  });
}
