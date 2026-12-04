import type { IAutoMovieHumanTrunkGroinWidth } from "@automovie/interface";
import { AutoMovieHumanTrunkShapes } from "../../../generation/AutoMovieHumanTrunkShapes";
import { AutoMovieHumanTrunkTapes } from "../../../generation/AutoMovieHumanTrunkTapes";

export function width(input: IAutoMovieHumanTrunkGroinWidth.IInput): number {
  const guess: number =
    AutoMovieHumanTrunkShapes.CROTCH_WIDTH * input.buttock;
  if (input.thigh === undefined || input.ratio === undefined) return guess;

  return AutoMovieHumanTrunkTapes.solve(
    2 * input.ratio * input.thigh,
    input.girth,
    guess,
  );
}
