import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";
import { AutoMovieHumanDeltoidSpan } from "../../../generation/AutoMovieHumanDeltoidSpan";

import { LOWER } from "./LOWER";
import { LOWER_GIRTH } from "./LOWER_GIRTH";
import { end } from "./end";

export function piece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const humerus: number = inputs.bones.humerus;
  const near: IPieceNear =
    AutoMovieHumanDeltoidSpan.end(inputs);
  const far: IPieceFar =
    end(inputs);
  const ridge: number = far.knot[1];

  return {
    name: "upper-arm-compartments",
    from: "deltoid insertion",
    to: "supracondylar ridge",
    walk: [near.row.s, far.row.s],
    rows: [
      near.row,
      AutoMovieHumanArmRows.row("u0.6", inputs.axis.upper(0.6 * humerus)),
      AutoMovieHumanArmRows.row("u0.75", inputs.axis.upper(0.75 * humerus)),
      far.row,
    ],
    knots: [
      near.knot,
      // Between the biceps girth and the ridge's, one monotone fall.
      [
        inputs.axis.upper(LOWER * humerus),
        ridge + LOWER_GIRTH * (inputs.tapes.bicep - ridge),
      ],
      far.knot,
    ],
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
