import type {
  IAutoMovieHumanHeadNoseFrame,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { humanHeadMathBell4 } from "../head-math/humanHeadMathBell4";

/**
 * Height of the tip's lobule at a distance from the midline.
 *
 * @param frame The nose's measures at the point's height.
 * @param ball The prior's `tipBall`: the lobule's lengths under and over the tip and across.
 * @param a Distance of the point from the midline, `|z|`.
 * @returns Height in millimetres.
 */
export function humanHeadNoseTipBall(
  frame: IAutoMovieHumanHeadNoseFrame.IFrame,
  ball: IAutoMovieHumanHeadPrior.IFace["tipBall"],
  a: number,
): number {
  return (
    frame.lead *
    humanHeadMathBell4(
      Math.hypot(
        frame.v / (frame.v < 0 ? ball[0]! : ball[1]!),
        a / (ball[2]! * frame.width),
      ),
    )
  );
}
