import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type {
  IAutoMovieViewOutline,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { value as read } from "../../curve/engineViewOutlineRead/value";

/** Read an outline's finite station value, whatever its derivatives. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  name: string,
): number {
  const result: IAutoMovieGeometryError.IResult<number> = read(outline, station);
  if (!result.success) throw new Error(`${name}: ${readGeometryFailureReason(result)}`);
  if (result.value === null) throw new Error(`${name}: The outline has no value.`);
  return result.value;
}
