import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHeadTilt,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { EVERYDAY_HEAD_TILT } from "./EVERYDAY_HEAD_TILT";

/**
 * Tilt the head toward one shoulder, hold and return, each a third of the time.
 */
export function everydayHeadTilt(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHeadTilt>,
): ReturnType<typeof EVERYDAY_HEAD_TILT> {
  const { degrees, duration, manner }: IAutoMovieMotionHumanHeadTilt =
    context.params;
  const third: IAutoMovieMotionHumanPhases.Length = {
    type: "part",
    of: duration ?? 0.9,
    share: 1 / 3,
  };
  return EVERYDAY_HEAD_TILT(context, {
    timing: {
      phases: [
        { name: "strokeStart", length: third, fixed: true },
        { name: "stroke", length: third, still: true },
        { name: "strokeEnd", length: third, fixed: true },
      ],
      names: { start: "ready", strokeEnd: "relax" },
      ...(duration === undefined && manner !== undefined ? { manner } : {}),
    },
    operands: [
      {
        type: "lookTilt",
        props: {
          start: "start",
          end: "end",
          rise: { start: "start", end: "stroke" },
          fall: { start: "strokeEnd", end: "end" },
          roll: degrees,
          toward: "right",
        },
      },
    ],
  });
}
