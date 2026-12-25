import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { ReadingPath } from "./ReadingPath";
import { checkNumber } from "./checkNumber";
import { checkRange } from "./checkRange";

/** Test the scalars of a rig that move no link. */
export function checkRigChannels(
  { rig }: IRigLayout,
  report: IReadingReport,
): void {
  rig.channels?.forEach((
    { range, rest, unit, speed, tolerance },
    index: number,
  ): void => {
    const segments: ReadingPath = ["channels", index];
    if (range && checkRange(report, [...segments, "range"], range))
      checkNumber(report, [...segments, "rest"], rest, { ...range, unit });
    checkNumber(report, [...segments, "speed"], speed, { above: 0 });
    checkNumber(report, [...segments, "tolerance"], tolerance, { above: 0, unit });
  });
}
