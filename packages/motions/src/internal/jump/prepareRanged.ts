import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareRangeSteppingFoot } from "../locomotion/prepareRangeSteppingFoot";

/**
 * A ground posture with its reaching foot in range; a landing has none.
 */
export function prepareRanged(
  body: IAutoMovieMotionHumanBody,
  phase: "left" | "right" | "landing",
): (
  posture: IAutoMovieMotionHumanPosture,
  solved?: number,
) => IAutoMovieMotionHumanPosture {
  if (phase === "landing")
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture =>
      posture;
  const range: ReturnType<typeof prepareRangeSteppingFoot> =
    prepareRangeSteppingFoot(body, phase);
  return (
    posture: IAutoMovieMotionHumanPosture,
    solved?: number,
  ): IAutoMovieMotionHumanPosture => range(posture, undefined, solved);
}
