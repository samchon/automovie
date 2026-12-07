import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { HUMAN_FOREARM_BELLY_BELLY } from "./HUMAN_FOREARM_BELLY_BELLY";
import { HUMAN_FOREARM_BELLY_FALL_FORTY } from "./HUMAN_FOREARM_BELLY_FALL_FORTY";
import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { humanElbowSpanEnd } from "../elbow-span/humanElbowSpanEnd";
import { humanForearmBellyEnd } from "./humanForearmBellyEnd";
import { humanForearmBellyGirthAtJunction } from "./humanForearmBellyGirthAtJunction";


/**
 * Build the span from the fixed inputs alone.
 */
export function humanForearmBellyPiece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const near: IPieceNear =
    humanElbowSpanEnd(inputs);
  const far: IPieceFar =
    humanForearmBellyEnd(inputs);
  const { forearm, wrist } = inputs.tapes;
  function at(share: number): number {
    return inputs.axis.fore(share * inputs.stylion);
  }
  const belly: number = at(HUMAN_FOREARM_BELLY_BELLY);
  const forty: number = at(0.4);
  function girthsAtWrist(wrist: number): readonly number[] {
    return [
      near.knot[1],
      forearm,
      wrist + HUMAN_FOREARM_BELLY_FALL_FORTY * (forearm - wrist),
      humanForearmBellyGirthAtJunction(forearm, wrist),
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
      humanArmRowsRow("f0.22", belly),
      humanArmRowsRow("f0.4", forty),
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
