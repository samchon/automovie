import type { IAutoMovieHumanArmPiece } from "@automovie/interface";
import { HUMAN_UPPER_ARM_COMPARTMENTS_LOWER } from "./HUMAN_UPPER_ARM_COMPARTMENTS_LOWER";
import { HUMAN_UPPER_ARM_COMPARTMENTS_LOWER_GIRTH } from "./HUMAN_UPPER_ARM_COMPARTMENTS_LOWER_GIRTH";
import { humanArmRowsRow } from "../arm-rows/humanArmRowsRow";
import { humanDeltoidSpanEnd } from "../deltoid-span/humanDeltoidSpanEnd";
import { humanUpperArmCompartmentsEnd } from "./humanUpperArmCompartmentsEnd";


/**
 * Build the span from the fixed inputs alone.
 */
export function humanUpperArmCompartmentsPiece(
  inputs: IAutoMovieHumanArmPiece.IInputs,
): IAutoMovieHumanArmPiece {
  const humerus: number = inputs.bones.humerus;
  const near: IPieceNear =
    humanDeltoidSpanEnd(inputs);
  const far: IPieceFar =
    humanUpperArmCompartmentsEnd(inputs);
  const ridge: number = far.knot[1];

  return {
    name: "upper-arm-compartments",
    from: "deltoid insertion",
    to: "supracondylar ridge",
    walk: [near.row.s, far.row.s],
    rows: [
      near.row,
      humanArmRowsRow("u0.6", inputs.axis.upper(0.6 * humerus)),
      humanArmRowsRow("u0.75", inputs.axis.upper(0.75 * humerus)),
      far.row,
    ],
    knots: [
      near.knot,
      // Between the biceps girth and the ridge's, one monotone fall.
      [
        inputs.axis.upper(HUMAN_UPPER_ARM_COMPARTMENTS_LOWER * humerus),
        ridge + HUMAN_UPPER_ARM_COMPARTMENTS_LOWER_GIRTH * (inputs.tapes.bicep - ridge),
      ],
      far.knot,
    ],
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
