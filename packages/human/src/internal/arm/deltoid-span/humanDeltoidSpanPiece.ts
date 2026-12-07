import type { IAutoMovieHumanArmPiece } from "@automovie/interface";

import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { HUMAN_DELTOID_SPAN_ROOT } from "./HUMAN_DELTOID_SPAN_ROOT";
import { HUMAN_DELTOID_SPAN_ROOT_GIRTH } from "./HUMAN_DELTOID_SPAN_ROOT_GIRTH";
import { humanDeltoidSpanEnd } from "./humanDeltoidSpanEnd";

/**
 * Build the span from the fixed inputs alone.
 */
export function humanDeltoidSpanPiece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const first: number = inputs.axis.upper(
    HUMAN_DELTOID_SPAN_ROOT * inputs.bones.humerus,
  );
  const last: IPieceLast =
    humanDeltoidSpanEnd(inputs);

  return {
    name: "deltoid",
    from: "first own section",
    to: "deltoid insertion",
    walk: [first, last.row.s],
    rows: [humanArmRowsRow("u0.3", first), last.row],
    knots: [
      [first, HUMAN_DELTOID_SPAN_ROOT_GIRTH * inputs.tapes.bicep],
      last.knot,
    ],
  };
}

interface IPieceLast {
  row: IAutoMovieHumanArmPiece.IRow;
  knot: [number, number];
}
