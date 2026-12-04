import type { IAutoMovieHumanArmPiece, IAutoMovieHumanArmSpanEnd } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";

import { SUPRACONDYLAR } from "./SUPRACONDYLAR";
import { SUPRACONDYLAR_GIRTH } from "./SUPRACONDYLAR_GIRTH";

export function end(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.upper(
    (1 - SUPRACONDYLAR) * inputs.bones.humerus,
  );

  return {
    row: AutoMovieHumanArmRows.row("ridge", s),
    knot: [s, SUPRACONDYLAR_GIRTH * inputs.tapes.elbow],
  };
}
