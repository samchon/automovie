import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeader,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { performLayered } from "../layered-action/performLayered";
import { ballBack } from "./ballBack";
import { ballLine } from "./ballLine";
import { sendBall } from "./sendBall";

/** Hinge the trunk, drive the forehead through a ball and rise. */
export function playHeader(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeader.IParams>,
): ReturnType<typeof performLayered> {
  const {
    ball,
    target,
    impact,
    recovery,
    speed,
    lift,
    manner,
  }: IAutoMovieMotionHumanHeader.IParams = context.params;
  const line: IAutoMovieMotionFrameTarget = ballLine(ball, target);
  const effector = { type: "head", point: "forehead" } as const;
  return performLayered<"start" | "lean" | "stroke" | "end">(context, {
    family: "header",
    decisive: "stroke",
    timing: {
      phases: [
        { name: "lean", length: impact, event: false },
        { name: "stroke", length: recovery },
      ],
      names: { start: "ready", end: "relax" },
      ...(manner === undefined ? {} : { manner }),
    },
    body: [
      AutoMovieMotionHumanTrunk.head({
        goal: {
          effector,
          target: ballBack(ball, line, {
            facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: -1 } },
          }),
          track: "live",
        },
        lean: true,
        recourse: ["lower"],
        start: "start",
        time: "stroke",
        end: "end",
      }),
    ],
    effects: sendBall({ ball, line, speed, lift, effector, time: "stroke" }),
  });
}
