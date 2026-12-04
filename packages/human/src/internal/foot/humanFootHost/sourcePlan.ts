import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanFootFrame, IAutoMovieHumanFootHost, IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";
import { AutoMovieHumanFootPlaces } from "../../../generation/AutoMovieHumanFootPlaces";
import { AutoMovieHumanFootPrior } from "../../../generation/AutoMovieHumanFootPrior";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";
import { AutoMovieHumanTrunkRows } from "../../../generation/AutoMovieHumanTrunkRows";

export function sourcePlan(
  d: IAutoMovieHumanFootFrame.IDimensions,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  back: number,
): IAutoMovieHumanFootHost.IPlan {
  const L: number = d.length;
  const first: number = (measures.ballOfFootLength * scale) / L;
  const longest: number = Math.max(
    ...AutoMovieHumanFootPlaces.TOES.map(
      (tip: { tip: number }): number => tip.tip,
    ),
  );
  const shortest: number = Math.min(
    ...AutoMovieHumanFootPlaces.TOES.map(
      (tip: { tip: number }): number => tip.tip / longest,
    ),
  );
  const end: number = Math.max(
    (first + shortest) / 2,
    first + AutoMovieHumanTrunkRows.MAX_GAP / L,
  );
  const named: [string, number][] = [
    ["heel", back / L / 2],
    ["ankle", back / L],
    ["instep", (measures.instepLength * scale) / L],
    ["ball", first],
    ...AutoMovieHumanReferenceOutlines.FOOT.rows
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
  named.sort(
    (a: [string, number], b: [string, number]): number => a[1] - b[1],
  );
  const kept: [string, number][] = named.filter(
    (row: [string, number], index: number): boolean =>
      index === 0 || row[1] !== named[index - 1]![1],
  );
  const cascade: readonly number[] = AutoMovieHumanFootPrior.PRIOR.cascade;
  const fifth: number =
    first +
    (cascade[0]! -
      cascade
        .slice(1)
        .reduce((sum: number, value: number): number => sum + value, 0)) /
      AutoMovieHumanFootPrior.CASCADE_FOOT;
  return { named: kept, end, first, fifth };
}
