import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IAutoMovieGeometryError } from "@automovie/interface";

/**
 * Unwrap a successful result, throwing its reason otherwise.
 *
 * A failed premise is never read as an absent source.
 */
export function admitted<T>(result: IAutoMovieGeometryError.IResult<T>): T {
  if (!result.success) throw new Error(readGeometryFailureReason(result));
  if (result.value === null) throw new Error("The section result has no geometry.");
  return result.value;
}
