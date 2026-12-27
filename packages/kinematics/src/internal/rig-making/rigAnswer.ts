import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IRigFinding } from "./IRigFinding";

/** Answer with the best value that could be made. It is a failure when anything is wrong with it. */
export function rigAnswer<Value>(
  value: Value,
  errors: readonly IRigFinding[],
  warnings: readonly IRigFinding[],
): IAutoMovieStagingResult<Value, Value> {
  return errors.length > 0
    ? { success: false, value, errors, warnings }
    : { success: true, value, warnings };
}
