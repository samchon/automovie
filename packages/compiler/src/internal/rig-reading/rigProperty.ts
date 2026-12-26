import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";
import { errorsOf } from "./errorsOf";

/** Keep the measurement's findings at the declaration that supplied its inputs. */
export function rigProperty(
  report: IRigFinding[],
  segments: IRigFinding["segments"],
  result: IAutoMovieStagingResult<number>,
): number | null {
  for (const finding of [...errorsOf(result), ...(result.warnings ?? [])])
    report.push({ ...finding, segments: [...segments, ...finding.segments] });
  return result.value;
}
