import type { IAutoMovieHumanHeadNoseFrame, IAutoMovieHumanHeadPrior } from "@automovie/interface";
import { AutoMovieHumanHeadMath } from "../../../generation/AutoMovieHumanHeadMath";

export function lobes(
  frame: IAutoMovieHumanHeadNoseFrame.IFrame,
  ala: IAutoMovieHumanHeadPrior.IFace["ala"],
  y: number,
  a: number,
): number {
  const half: number = (y < frame.lobeY ? ala[4]! : ala[3]!) * frame.span;
  function lobe(d: number): number {
    return AutoMovieHumanHeadMath.bell2(
      (y - frame.lobeY) / half,
      (d - ala[1]! * frame.width) / (ala[5]! * frame.width),
    );
  }
  return ((ala[0]! * frame.width) / 14) * (lobe(a) + lobe(-a));
}
