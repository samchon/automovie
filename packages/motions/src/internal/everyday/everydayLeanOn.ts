import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";

import type { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { STOOD_POSTURE } from "../base/STOOD_POSTURE";
import { EVERYDAY_LEAN_ON } from "./EVERYDAY_LEAN_ON";

/** Tilt onto a support over the entered soles, bear on it and stand again. */
export function everydayLeanOn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ILeanOn>,
): ReturnType<typeof EVERYDAY_LEAN_ON> {
  const {
    effector,
    target,
    angle,
    approach,
    hold,
    recovery,
  }: AutoMovieMotionHumanEveryday.ILeanOn = context.params;
  const leaned: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...STOOD_POSTURE,
    pitch: effector.type === "back" ? -angle : angle,
  };
  return EVERYDAY_LEAN_ON(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        { name: "contact", length: hold, fixed: true, still: true },
        { name: "release", length: recovery, fixed: true },
      ],
    },
    operands: [
      {
        type: "support",
        props: {
          contacts: [
            { effector: { type: "foot", side: "left" } },
            { effector: { type: "foot", side: "right" } },
            { effector, target, start: "contact", end: "release" },
          ],
          keys: [
            { time: "start", posture: STOOD_POSTURE, stop: true },
            { time: "contact", posture: leaned, stop: true },
            { time: "release", posture: leaned, stop: true },
            { time: "end", posture: STOOD_POSTURE, stop: true },
          ],
          balance: "static",
          ends: "standing",
        },
      },
    ],
  });
}
