import type { IAutoMovieHumanArmPiece, IAutoMovieHumanArmSpanEnd } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";

import { JUNCTION } from "./JUNCTION";
import { girthAtJunction } from "./girthAtJunction";

export function end(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.fore(JUNCTION * inputs.stylion);
  const { forearm, wrist } = inputs.tapes;

  return {
    row: AutoMovieHumanArmRows.row("f0.6", s),
    knot: [s, girthAtJunction(forearm, wrist)],
  };
}
