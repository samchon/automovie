import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { checkNumber } from "./checkNumber";
import { findRigCoordinate } from "./findRigCoordinate";

/** Test that each sound of a rig moves coordinates that the rig has. */
export function checkRigSounds(
  layout: IRigLayout,
  report: IReadingReport,
): void {
  layout.rig.sounds?.forEach(({ values }, index: number): void =>
    values.forEach(({ value, ...coordinate }, number: number): void => {
      const place: ReadingPath = ["sounds", index, "values", number];
      findRigCoordinate(layout, report, place, coordinate);
      checkNumber(report, [...place, "value"], value, {});
    }),
  );
}
