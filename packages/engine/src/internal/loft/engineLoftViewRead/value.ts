import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieViewOutline,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { value as read } from "../../curve/engineViewOutlineRead/value";

/** Read an outline's finite station value, whatever its derivatives. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  name: string,
): number {
  const result: IAutoMovieResult<number, IAutoMovieGeometryError, null> = read(outline, station);
  if (!result.success) throw new Error(`${name}: ${readGeometryFailureReason(result)}`);
  return result.value;
}
