import type { IAutoMovieHumanArmPiece, IAutoMovieHumanArmSpanEnd } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";

import { EDGE } from "./EDGE";

export function end(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.fore(EDGE * inputs.stylion);

  return {
    row: AutoMovieHumanArmRows.row("f0.1", s),
    knot: [s, Math.min(inputs.tapes.elbow, inputs.tapes.forearm)],
  };
}
