import type { IAutoMovieHumanTrunkGroinWidth } from "@automovie/interface";

import { HUMAN_TRUNK_SHAPES_CROTCH_WIDTH } from "../trunk-shapes/HUMAN_TRUNK_SHAPES_CROTCH_WIDTH";
import { humanTrunkTapesSolve } from "../trunk-tapes/humanTrunkTapesSolve";

/**
 * The crotch's half width.
 *
 * @param input The buttock's width, the tape, the ratio and the ring's girth.
 * @returns The half width, mm.
 */
export function humanTrunkGroinWidth(
  input: IAutoMovieHumanTrunkGroinWidth.IInput,
): number {
  const guess: number =
    HUMAN_TRUNK_SHAPES_CROTCH_WIDTH * input.buttock;
  if (input.thigh === undefined || input.ratio === undefined) return guess;

  return humanTrunkTapesSolve(
    2 * input.ratio * input.thigh,
    input.girth,
    guess,
  );
}
