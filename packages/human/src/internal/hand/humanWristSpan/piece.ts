import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";
import { AutoMovieHumanForearmBelly } from "../../../generation/AutoMovieHumanForearmBelly";

import { FALL_EIGHTY } from "./FALL_EIGHTY";
import { end } from "./end";

export function piece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const near: IPieceNear =
    AutoMovieHumanForearmBelly.end(inputs);
  const far: IPieceFar =
    end(inputs);
  const { forearm, wrist } = inputs.tapes;
  const eighty: number = inputs.axis.fore(0.8 * inputs.stylion);
  const flat: number = inputs.axis.fore(0.95 * inputs.stylion);
  function girthsAtWrist(wrist: number): readonly number[] {
    return [
      AutoMovieHumanForearmBelly.girthAtJunction(forearm, wrist),
      wrist + FALL_EIGHTY * (forearm - wrist),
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
      AutoMovieHumanArmRows.row("f0.8", eighty),
      AutoMovieHumanArmRows.row("f0.95", flat),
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
