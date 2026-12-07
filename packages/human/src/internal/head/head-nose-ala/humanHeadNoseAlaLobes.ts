import type {
  IAutoMovieHumanHeadNoseFrame,
  IAutoMovieHumanHeadPrior,
} from "@automovie/interface";

import { humanHeadMathBell2 } from "../head-math/humanHeadMathBell2";

/**
 * Height of both lobes at a distance from the midline.
 *
 * @param frame The nose's measures at the point's height.
 * @param ala The prior's alar row.
 * @param y Height of the point.
 * @param a Distance of the point from the midline, `|z|`.
 * @returns Height in millimetres.
 */
export function humanHeadNoseAlaLobes(
  frame: IAutoMovieHumanHeadNoseFrame.IFrame,
  ala: IAutoMovieHumanHeadPrior.IFace["ala"],
  y: number,
  a: number,
): number {
  const half: number = (y < frame.lobeY ? ala[4]! : ala[3]!) * frame.span;
  function lobe(d: number): number {
    return humanHeadMathBell2(
      (y - frame.lobeY) / half,
      (d - ala[1]! * frame.width) / (ala[5]! * frame.width),
    );
  }
  return ((ala[0]! * frame.width) / 14) * (lobe(a) + lobe(-a));
}
