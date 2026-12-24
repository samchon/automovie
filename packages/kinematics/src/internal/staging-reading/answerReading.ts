import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IReadingFinding } from "./IReadingFinding";

/** Answer with what was read and beside it with everything that differs from the declaration. */
export function answerReading<Value>(
  value: Value | null,
  errors: readonly IReadingFinding[],
  warnings: readonly IReadingFinding[],
): IAutoMovieStagingResult<Value, Value | null> {
  const beside = warnings.length > 0 ? { warnings } : {};
  return value !== null && errors.length === 0
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
