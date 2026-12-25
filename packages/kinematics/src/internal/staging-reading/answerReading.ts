import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";


/** Answer with what was read and beside it with everything that differs from the declaration. */
export function answerReading<Value>(
  value: Value | null,
  errors: readonly Reading.IReadingFinding[],
  warnings: readonly Reading.IReadingFinding[],
): IAutoMovieStagingResult<Value, Value | null> {
  const beside = warnings.length > 0 ? { warnings } : {};
  return value !== null && errors.length === 0
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
