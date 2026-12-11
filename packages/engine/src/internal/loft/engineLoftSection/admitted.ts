import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

/**
 * Unwrap a successful result, throwing its reason otherwise.
 *
 * A failed premise is never read as an absent source.
 */
export function admitted<T>(result: IAutoMovieResult<T, IAutoMovieGeometryError, null>): T {
  if (!result.success) throw new Error(readGeometryFailureReason(result));
  return result.value;
}
