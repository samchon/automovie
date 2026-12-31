import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

/** Answer with what was read and beside it with everything that differs from the declaration. */
export function answerReading<Value>(
  value: Value | null,
  errors: readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[],
  warnings: readonly AutoMovieGeometryRigReadingOperations.IReadingFinding[],
): IAutoMovieStagingResult<Value, Value | null> {
  const beside = warnings.length > 0 ? { warnings } : {};
  return value !== null && errors.length === 0
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}
