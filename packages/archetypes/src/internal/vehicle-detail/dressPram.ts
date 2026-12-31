import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import type { ICellDress } from "../detail-forms/ICellDress";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { dressModel } from "../detail-forms/dressModel";
import { BODY_DRESS } from "./BODY_DRESS";
import { WHEEL_DRESS } from "./WHEEL_DRESS";

/** Dress a pram. Its frame is of plain tubes and its hood of cloth, which show nothing more. */
export function dressPram(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypePram.Affordance, AutoMovieArchetypePram.Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): IAutoMovieModelDeclaration<AutoMovieArchetypePram.Affordance, AutoMovieArchetypePram.Dimension> {
  return dressModel(model, detail, ROWS);
}

/** A wall quilted in three rolls under a rolled rim. A design choice. */
const wall = (thin: "x" | "z"): IDetailForm.Dress => bodies(
  ...ROLLS.map(([low, high, inset]): ICellDress.IBody => {
    const thick = [[-0.5, inset], [0.5, -inset]] as const;
    return thin === "x"
      ? block([thick, [low, high], [-0.49, 0.49]], "z", 0.35)
      : block([[-0.49, 0.49], [low, high], thick], "x", 0.35);
  }),
);

/** From where to where up the wall, and how far in from its faces. */
const ROLLS: readonly (readonly [low: ICellDress.Place, high: ICellDress.Place, inset: number])[] = [
  [-0.5, -0.12, 0.06],
  [-0.16, 0.22, 0.06],
  [0.18, [0.5, -0.4], 0.06],
  [[0.5, -0.9], 0.5, 0],
];

const ROWS: readonly IDetailForm.Row[] = [
  [/^bassinet$/, BODY_DRESS.cast],
  [/^(left|right)Wall$/, wall("x")],
  [/^(front|back)Wall$/, wall("z")],
  [/^(front|back)(Left|Right)Wheel$/, WHEEL_DRESS.slick],
  [/^(front|back)(Left|Right)Wheel-rim$/, WHEEL_DRESS.rim],
  [/^(front|back)(Left|Right)Wheel-hub$/, WHEEL_DRESS.flanged],
  [/^bar$/, WHEEL_DRESS.foam],
  [/^brakeLever$/, BODY_DRESS.treadle],
];
