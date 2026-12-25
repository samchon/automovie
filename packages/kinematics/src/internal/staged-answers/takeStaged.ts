import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { StagedFinding } from "./StagedFinding";

/**
 * Take the value of an answer, and add what is wrong with it to a list.
 *
 * Whoever needs only a part of its answers goes on without the one that has no value.
 *
 * @returns `null` when nothing could be made.
 */
export function takeStaged<Value, Fallback>(
  answer: IAutoMovieStagingResult<Value, Fallback>,
  findings: StagedFinding[],
): Value | Fallback {
  if (!answer.success) findings.push(...answer.errors);
  findings.push(...(answer.warnings ?? []));
  return answer.value;
}
