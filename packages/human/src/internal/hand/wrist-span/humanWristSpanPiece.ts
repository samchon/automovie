import type { IAutoMovieHumanArmPiece } from "@automovie/interface";

import { humanArmRowsRow } from "../../arm/arm-rows/humanArmRowsRow";
import { humanForearmBellyEnd } from "../../arm/forearm-belly/humanForearmBellyEnd";
import { humanForearmBellyGirthAtJunction } from "../../arm/forearm-belly/humanForearmBellyGirthAtJunction";
import { HUMAN_WRIST_SPAN_FALL_EIGHTY } from "./HUMAN_WRIST_SPAN_FALL_EIGHTY";
import { humanWristSpanEnd } from "./humanWristSpanEnd";

/**
 * Build the span from the fixed inputs alone.
 */
export function humanWristSpanPiece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const near: IPieceNear =
    humanForearmBellyEnd(inputs);
  const far: IPieceFar =
    humanWristSpanEnd(inputs);
  const { forearm, wrist } = inputs.tapes;
  const eighty: number = inputs.axis.fore(0.8 * inputs.stylion);
  const flat: number = inputs.axis.fore(0.95 * inputs.stylion);
  function girthsAtWrist(wrist: number): readonly number[] {
    return [
      humanForearmBellyGirthAtJunction(forearm, wrist),
      wrist + HUMAN_WRIST_SPAN_FALL_EIGHTY * (forearm - wrist),
      wrist,
    ];
  }
  const girths: readonly number[] = girthsAtWrist(wrist);

  return {
    name: "wrist",
    from: "musculotendinous junction",
    to: "wrist crease",
    walk: [near.row.s, far.row.s],
    rows: [
      near.row,
      humanArmRowsRow("f0.8", eighty),
      humanArmRowsRow("f0.95", flat),
      far.row,
    ],
    knots: [near.knot, [eighty, girths[1]!], far.knot],
    girthsAtWrist,
  };
}

interface IPieceNear {
  row: IAutoMovieHumanArmPiece.IRow;
  knot: [number, number];
}

interface IPieceFar {
  row: IAutoMovieHumanArmPiece.IRow;
  knot: [number, number];
}
