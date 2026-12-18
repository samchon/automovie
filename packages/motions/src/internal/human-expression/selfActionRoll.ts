import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import { AutoMovieMotionHumanRepeat } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";
import { ROLL_BONES } from "./ROLL_BONES";
import { SELF_ACTION } from "./SELF_ACTION";

/**
 * Circle the neck or both shoulders through a quarter of their flexion and
 * abduction, one second an orbit (provisional).
 */
export function selfActionRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams>,
  kind: "neckRoll" | "shoulderRoll",
): ReturnType<typeof SELF_ACTION> {
  const count: number = context.params.count ?? 2;
  return SELF_ACTION(context, {
    timing: {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "prepare", length: 0.4, event: false },
        { name: "strokeStart", length: count },
        { name: "strokeEnd", length: 0.15, still: true },
        { name: "recover", length: 0.4 },
      ],
    },
    groups: [
      [
        AutoMovieMotionHumanRepeat.of<"strokeStart" | "strokeEnd">({
          count,
          start: "strokeStart",
          end: "strokeEnd",
          events: "rollPeak",
          stroke: AutoMovieMotionHumanRepeat.jointOrbit({
            bones: ROLL_BONES[kind],
            flexion: 0.25,
            abduction: 0.25,
          }),
        }),
      ],
    ],
  });
}
