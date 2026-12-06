import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { humanElbowSpanEnd } from "./humanElbowSpanEnd";
import { humanUpperArmCompartmentsEnd } from "../upper-arm-compartments/humanUpperArmCompartmentsEnd";


/**
 * Build the span from the fixed inputs alone.
 */
export function humanElbowSpanPiece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const near: IPieceNear =
    humanUpperArmCompartmentsEnd(inputs);
  const far: IPieceFar =
    humanElbowSpanEnd(inputs);

  return {
    name: "elbow",
    from: "supracondylar ridge",
    to: "elbow distal edge",
    walk: [near.row.s, far.row.s],
    rows: [
      near.row,
      humanArmRowsRow("elbow", inputs.axis.elbow),
      far.row,
    ],
    knots: [near.knot, [inputs.axis.elbow, inputs.tapes.elbow], far.knot],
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
