import type {
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmSpanEnd,
} from "@automovie/interface";

import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { HUMAN_UPPER_ARM_COMPARTMENTS_SUPRACONDYLAR } from "./HUMAN_UPPER_ARM_COMPARTMENTS_SUPRACONDYLAR";
import { HUMAN_UPPER_ARM_COMPARTMENTS_SUPRACONDYLAR_GIRTH } from "./HUMAN_UPPER_ARM_COMPARTMENTS_SUPRACONDYLAR_GIRTH";

/**
 * The row and girth knot at the supracondylar ridge, which this span owns and
 * the elbow span copies.
 *
 * @param inputs The fixed inputs.
 */
export function humanUpperArmCompartmentsEnd(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.upper(
    (1 - HUMAN_UPPER_ARM_COMPARTMENTS_SUPRACONDYLAR) * inputs.bones.humerus,
  );

  return {
    row: humanArmRowsRow("ridge", s),
    knot: [
      s,
      HUMAN_UPPER_ARM_COMPARTMENTS_SUPRACONDYLAR_GIRTH * inputs.tapes.elbow,
    ],
  };
}
