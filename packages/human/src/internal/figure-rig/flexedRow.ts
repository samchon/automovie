import type { IAutoMovieRigRangeBy } from "@automovie/interface";

import type { IHumanAngleRange } from "../humanoid-rom/IHumanAngleRange";
import type { IHumanFlexedCeiling } from "../humanoid-rom/IHumanFlexedCeiling";

/** The free range at a bend in degrees after the turn that follows the bend. */
export function flexedRow(
  range: IHumanAngleRange,
  flexed: IHumanFlexedCeiling | null | undefined,
  at: number,
  taken: number,
): IAutoMovieRigRangeBy.IRow {
  const share: number = flexed
    ? Math.min(1, Math.max(0, at / flexed.flexion))
    : 0;
  return {
    at,
    least: range.min + share * ((flexed?.min ?? range.min) - range.min) - taken,
    most: range.max + share * ((flexed?.max ?? range.max) - range.max) - taken,
  };
}
