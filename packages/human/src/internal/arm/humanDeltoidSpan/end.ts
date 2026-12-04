import type { IAutoMovieHumanArmPiece, IAutoMovieHumanArmSpanEnd } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";

import { insertion } from "./insertion";

export function end(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = insertion(inputs);

  return {
    row: AutoMovieHumanArmRows.row("u0.45", s),
    knot: [s, inputs.tapes.bicep],
  };
}
