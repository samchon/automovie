import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewOutline,
} from "@automovie/interface";

import { value as read } from "../../curve/engineViewOutlineRead/value";
import { mapGeometryFailureReason } from "../../geometry-result/mapGeometryFailureReason";

/** Read an outline's finite station value, whatever its derivatives. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
  name: string,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const result: IAutoMovieResult<number, IAutoMovieGeometryError, null> = read(
    outline,
    station,
  );
  return result.success
    ? result
    : mapGeometryFailureReason(
        result,
        (reason: string): string => `${name}: ${reason}`,
      );
}
