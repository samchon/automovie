import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { mapStation } from "../engineViewParameter/mapStation";
import { outsideParameter } from "../engineViewParameter/outsideParameter";
import { valueAt } from "./valueAt";

/** Read the scalar value without derivatives or allocation. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  const x: number | null = mapStation(outline.parameter, station);
  if (x === null)
    return refuseGeometry("measurement", outsideParameter(outline.parameter!, station).message);
  return { success: true, value: valueAt(outline, station, x) };
}
