import type { IAutoMovieHumanFootFrame } from "@automovie/interface";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";

export function half(
  frame: IAutoMovieHumanFootFrame.IFrame,
  index: number,
): number {
  return 0.5 * AutoMovieHumanFootPrior.PRIOR.toes[index]!.breadth * frame.B;
}
