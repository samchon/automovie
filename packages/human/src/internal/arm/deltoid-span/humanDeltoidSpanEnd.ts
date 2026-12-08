import type {
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmSpanEnd,
} from "@automovie/interface";

import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { humanDeltoidSpanInsertion } from "./humanDeltoidSpanInsertion";

/**
 * The row and girth knot at the insertion, which this span owns and the
 * upper-arm compartments copy.
 *
 * @param inputs The fixed inputs.
 */
export function humanDeltoidSpanEnd(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = humanDeltoidSpanInsertion(inputs);

  return {
    row: humanArmRowsRow("u0.45", s),
    knot: [s, inputs.tapes.bicep],
  };
}
