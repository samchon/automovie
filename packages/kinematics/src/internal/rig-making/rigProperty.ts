import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";
import { errorsOf } from "./errorsOf";

/** Keep the measurement's findings at the declaration that supplied its inputs. */
export function rigProperty<Value>(
  report: IRigFinding[],
  segments: IRigFinding["segments"],
  result: IAutoMovieStagingResult<Value>,
): Value | null {
  for (const finding of [...errorsOf(result), ...(result.warnings ?? [])])
    report.push({ ...finding, segments: [...segments, ...finding.segments] });
  return result.value;
}
