import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { bindBySide } from "../layered-action/bindBySide";
import { SELF_ACTION } from "./SELF_ACTION";
import { declareRaisedHand } from "./declareRaisedHand";

/**
 * Raise a fist to eye height ahead of the shoulder and drop it a fifth of the
 * arm on every beat (provisional shares).
 */
export function selfActionFistPump(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
): ReturnType<typeof SELF_ACTION> {
  return SELF_ACTION(
    context,
    bindBySide<"prepare" | "lift" | "strokeStart" | "strokeEnd" | "recover" | "lower">(
      context.params.hand ?? { type: "dominant", limb: "hand" },
      (side: AutoMovieHumanSide) => pump(context.params, side),
    ),
  );
}

/** Pump the fist of one hand. */
function pump(
  params: IAutoMovieMotionHumanSelfAction.IParams,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanBinding<"prepare" | "lift" | "strokeStart" | "strokeEnd" | "recover" | "lower"> {
  const count: number = params.count ?? 3;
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
  return {
    timing: {
      ...(params.manner === undefined ? {} : { manner: params.manner }),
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
  };
}
