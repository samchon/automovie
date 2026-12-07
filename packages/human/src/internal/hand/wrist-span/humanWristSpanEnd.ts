import type {
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmSpanEnd,
} from "@automovie/interface";

import { humanArmRowsRow } from "../../arm/arm-rows/humanArmRowsRow";

/**
 * The row and girth knot at the wrist crease, which this span owns and the
 * hand's heel copies: the heel takes the crease layer's section, its four
 * guides' radius jets at knots 0, 40, 80 and 120 of the arm's 160 control
 * points (forward: the radial border at the styloid, lateral: the dorsum,
 * back: the ulnar border, medial: the palmar side) and the wrist tape over
 * stylion, and builds the skin of the heel, from the crease to the thumb's
 * branch, on them. The heel and the crease layer's jet are the hand's;
 * this span only publishes where its tube ends.
 *
 * @param inputs The fixed inputs.
 */
export function humanWristSpanEnd(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.fore(inputs.stylion);

  return {
    row: humanArmRowsRow("f0.95", s),
    knot: [s, inputs.tapes.wrist],
  };
}
