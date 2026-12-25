import type { IAutoMovieRigBreaking } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { checkNumber } from "./checkNumber";

/** Test what a joint or a loop bears before it comes apart. */
export function checkBreaking(
  report: IReadingReport,
  segments: ReadingPath,
  breaks: IAutoMovieRigBreaking | undefined,
): void {
  for (const [field, unit] of [["force", "N"], ["moment", "N m"]] as const)
    checkNumber(report, [...segments, field], breaks?.[field], {
      above: 0,
      unit,
    });
}
