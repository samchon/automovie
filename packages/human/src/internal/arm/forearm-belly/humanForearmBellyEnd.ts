import type {
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmSpanEnd,
} from "@automovie/interface";

import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { HUMAN_FOREARM_BELLY_JUNCTION } from "./HUMAN_FOREARM_BELLY_JUNCTION";
import { humanForearmBellyGirthAtJunction } from "./humanForearmBellyGirthAtJunction";

/**
 * The row and girth knot at the junction, which this span owns and the wrist
 * span copies.
 *
 * @param inputs The fixed inputs.
 */
export function humanForearmBellyEnd(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmSpanEnd {
  const s: number = inputs.axis.fore(
    HUMAN_FOREARM_BELLY_JUNCTION * inputs.stylion,
  );
  const { forearm, wrist } = inputs.tapes;

  return {
    row: humanArmRowsRow("f0.6", s),
    knot: [s, humanForearmBellyGirthAtJunction(forearm, wrist)],
  };
}
