import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineNaturalSpline,
} from "@automovie/engine";
import type {
  IAutoMovieHumanHeadCompiled,
  IAutoMovieHumanHeadNoseFrame,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { humanHeadMathBell } from "../head-math/humanHeadMathBell";
import { HUMAN_HEAD_NOSE_BRIDGE_ROOT } from "./HUMAN_HEAD_NOSE_BRIDGE_ROOT";

/**
 * Height of the ridge at a distance from the midline.
 *
 * @param compiled The prior's profile and dorsum splines.
 * @param knots The profile's knots, whose first is the nasion's share.
 * @returns Height by section frame and distance from the midline, in millimetres.
 */
export function humanHeadNoseBridgePrepareRidge(
  compiled: Pick<IAutoMovieHumanHeadCompiled, "profile" | "dorsum">,
  knots: IAutoMovieHumanHeadPrior.IFace["profileKnots"],
): (frame: IAutoMovieHumanHeadNoseFrame.IFrame, a: number) => number {
  const nasion: number = knots[0]!;
  const smoother: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (frame: IAutoMovieHumanHeadNoseFrame.IFrame, a: number): number => {
    const v: number = frame.v;
    return v > nasion && v < 1
      ? Math.max(
          0,
          AutoMovieEngineNaturalSpline.evaluate(compiled.profile, v),
        ) *
          smoother((1 - v) / HUMAN_HEAD_NOSE_BRIDGE_ROOT) *
          frame.lead *
          humanHeadMathBell(
            a /
              (frame.width *
                AutoMovieEngineNaturalSpline.evaluate(compiled.dorsum, v)),
          )
      : 0;
  };
}
