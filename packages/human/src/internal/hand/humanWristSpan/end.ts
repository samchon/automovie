import type { IAutoMovieHumanArmPiece, IAutoMovieHumanArmSpanEnd } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";

export function end(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.fore(inputs.stylion);

  return {
    row: AutoMovieHumanArmRows.row("f0.95", s),
    knot: [s, inputs.tapes.wrist],
  };
}
