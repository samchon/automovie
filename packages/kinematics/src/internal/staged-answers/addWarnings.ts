import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { StagedFinding } from "./StagedFinding";

/** Hand on with an answer what was assumed for the answers that it was made from. */
export function addWarnings<Value>(
  answer: IAutoMovieStagingResult<Value>,
  from: readonly { readonly warnings?: readonly StagedFinding[] }[],
): IAutoMovieStagingResult<Value> {
  const warnings: readonly StagedFinding[] = [
    ...from.flatMap((one) => one.warnings ?? []),
    ...(answer.warnings ?? []),
  ];
  return warnings.length > 0 ? { ...answer, warnings } : answer;
}
