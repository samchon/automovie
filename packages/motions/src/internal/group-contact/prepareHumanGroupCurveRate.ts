import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { HUMAN_GROUP_FIXED_TRANSLATION_CELL as FIXED } from "./HUMAN_GROUP_FIXED_TRANSLATION_CELL";
import type { IHumanGroupCurveCells as ICurveCells } from "./IHumanGroupCurveCells";
import type { IHumanGroupCurveRate } from "./IHumanGroupCurveRate";
import { boundHumanGroupCurve as bound } from "./boundHumanGroupCurve";
import { prepareHumanGroupCurveCells as prepareCurveCells } from "./prepareHumanGroupCurveCells";

/** Bind a three-component angular curve's rate on each of its cells. */
export function prepareHumanGroupCurveRate(
  curve: IAutoMovieMotionHumanPreparedCurve,
): IHumanGroupCurveRate {
  const cells: ICurveCells = prepareCurveCells(curve);
  return {
    keys: cells.keys,
    rate: (window): number | undefined =>
      bound(cells.cell(window.start), FIXED, window.end, 0),
  };
}
