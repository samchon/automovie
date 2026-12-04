import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { AutoMovieHumanArmRows } from "../../../generation/AutoMovieHumanArmRows";
import { AutoMovieHumanElbowSpan } from "../../../generation/AutoMovieHumanElbowSpan";

import { BELLY } from "./BELLY";
import { FALL_FORTY } from "./FALL_FORTY";
import { girthAtJunction } from "./girthAtJunction";
import { end } from "./end";

export function piece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const near: IPieceNear =
    AutoMovieHumanElbowSpan.end(inputs);
  const far: IPieceFar =
    end(inputs);
  const { forearm, wrist } = inputs.tapes;
  function at(share: number): number {
    return inputs.axis.fore(share * inputs.stylion);
  }
  const belly: number = at(BELLY);
  const forty: number = at(0.4);
  function girthsAtWrist(wrist: number): readonly number[] {
    return [
      near.knot[1],
      forearm,
      wrist + FALL_FORTY * (forearm - wrist),
      girthAtJunction(forearm, wrist),
    ];
  }
  const girths: readonly number[] = girthsAtWrist(wrist);

  return {
    name: "forearm-belly",
    from: "elbow distal edge",
    to: "musculotendinous junction",
    walk: [near.row.s, far.row.s],
    rows: [
      near.row,
      AutoMovieHumanArmRows.row("f0.22", belly),
      AutoMovieHumanArmRows.row("f0.4", forty),
      far.row,
    ],
    knots: [
      near.knot,
      [belly, girths[1]!],
      [forty, girths[2]!],
      [far.knot[0], girths[3]!],
    ],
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
