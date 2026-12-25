import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type {
  IAutoMovieConstructionSplitBand,
} from "../../geometry/construction/IAutoMovieConstructionSplitBand";

export function railAtConstructionSplitBand(
  side: IAutoMovieConstructionSplitBand.ISide,
  psi: number,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  return side.along === undefined
    ? { success: true, value: side.station }
    : side.along(psi);
}
