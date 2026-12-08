import type {
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmSpanEnd,
} from "@automovie/interface";

import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { HUMAN_ELBOW_SPAN_EDGE } from "./HUMAN_ELBOW_SPAN_EDGE";

/**
 * The row and girth knot at the distal edge, which this span owns and the
 * forearm belly copies. A forearm thinner than the elbow is as full as its
 * belly to the belly, and a thicker one rises from the elbow there, so the
 * girth at the edge is the lesser of the two tapes (the references' edge
 * girth is 0.999 to 1.02 of it).
 *
 * @param inputs The fixed inputs.
 */
export function humanElbowSpanEnd(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.fore(HUMAN_ELBOW_SPAN_EDGE * inputs.stylion);

  return {
    row: humanArmRowsRow("f0.1", s),
    knot: [s, Math.min(inputs.tapes.elbow, inputs.tapes.forearm)],
  };
}
