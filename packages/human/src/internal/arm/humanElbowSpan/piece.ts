import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";
import { AutoMovieHumanUpperArmCompartments } from "../../../generation/AutoMovieHumanUpperArmCompartments";

import { end } from "./end";

export function piece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const near: IPieceNear =
    AutoMovieHumanUpperArmCompartments.end(inputs);
  const far: IPieceFar =
    end(inputs);

  return {
    name: "elbow",
    from: "supracondylar ridge",
    to: "elbow distal edge",
    walk: [near.row.s, far.row.s],
    rows: [
      near.row,
      AutoMovieHumanArmRows.row("elbow", inputs.axis.elbow),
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
