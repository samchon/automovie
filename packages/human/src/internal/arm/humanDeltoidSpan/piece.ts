import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";

import { ROOT } from "./ROOT";
import { ROOT_GIRTH } from "./ROOT_GIRTH";
import { end } from "./end";

export function piece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const first: number = inputs.axis.upper(ROOT * inputs.bones.humerus);
  const last: IPieceLast =
    end(inputs);

  return {
    name: "deltoid",
    from: "first own section",
    to: "deltoid insertion",
    walk: [first, last.row.s],
    rows: [AutoMovieHumanArmRows.row("u0.3", first), last.row],
    knots: [[first, ROOT_GIRTH * inputs.tapes.bicep], last.knot],
  };
}

interface IPieceLast {
  row: IAutoMovieHumanArmPiece.IRow;
  knot: [number, number];
}
