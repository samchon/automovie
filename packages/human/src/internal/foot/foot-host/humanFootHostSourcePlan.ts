import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootHost,
  IAutoMovieHumanReferenceOutlineTypes,
} from "@automovie/interface";

import { HUMAN_REFERENCE_OUTLINES_FOOT } from "../../body-anatomy/reference-outlines/HUMAN_REFERENCE_OUTLINES_FOOT";
import { HUMAN_TRUNK_ROWS_MAX_GAP } from "../../trunk/trunk-rows/HUMAN_TRUNK_ROWS_MAX_GAP";
import { HUMAN_FOOT_PLACES_TOES } from "../foot-places/HUMAN_FOOT_PLACES_TOES";
import { HUMAN_FOOT_PRIOR_CASCADE_FOOT } from "../foot-prior/HUMAN_FOOT_PRIOR_CASCADE_FOOT";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";

/**
 * Preserve every anatomical/table station once, so inserting the public ball
 * or instep cannot make normalization use a different source spline.
 */
export function humanFootHostSourcePlan(
  d: IAutoMovieHumanFootFrame.IDimensions,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  back: number,
): IAutoMovieHumanFootHost.IPlan {
  const L: number = d.length;
  const first: number = (measures.ballOfFootLength * scale) / L;
  const longest: number = Math.max(
    ...HUMAN_FOOT_PLACES_TOES.map(
      (tip: { tip: number }): number => tip.tip,
    ),
  );
  const shortest: number = Math.min(
    ...HUMAN_FOOT_PLACES_TOES.map(
      (tip: { tip: number }): number => tip.tip / longest,
    ),
  );
  const end: number = Math.max(
    (first + shortest) / 2,
    first + HUMAN_TRUNK_ROWS_MAX_GAP / L,
  );
  const named: [string, number][] = [
    ["heel", back / L / 2],
    ["ankle", back / L],
    ["instep", (measures.instepLength * scale) / L],
    ["ball", first],
    ...HUMAN_REFERENCE_OUTLINES_FOOT.rows
      .filter(
        (row: IAutoMovieHumanReferenceOutlineTypes.IRow): boolean =>
          row.share > 0 && row.share < end,
      )
      .map(
        (
          row: IAutoMovieHumanReferenceOutlineTypes.IRow,
        ): [string, number] => [`outline ${row.share}`, row.share],
      ),
  ];
  named.sort((a: [string, number], b: [string, number]): number => a[1] - b[1]);
  const kept: [string, number][] = named.filter(
    (row: [string, number], index: number): boolean =>
      index === 0 || row[1] !== named[index - 1]![1],
  );
  const cascade: readonly number[] = HUMAN_FOOT_PRIOR_PRIOR.cascade;
  const fifth: number =
    first +
    (cascade[0]! -
      cascade
        .slice(1)
        .reduce((sum: number, value: number): number => sum + value, 0)) /
      HUMAN_FOOT_PRIOR_CASCADE_FOOT;
  return { named: kept, end, first, fifth };
}
