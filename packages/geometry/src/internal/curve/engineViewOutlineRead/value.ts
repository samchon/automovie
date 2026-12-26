import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { at as atViewParameter } from "../engineViewParameter/at";
import { contains as containsViewParameter } from "../engineViewParameter/contains";
import { valueAt } from "./valueAt";

/** Read the scalar value without derivatives or allocation. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieResult<number, IAutoMovieGeometryError, null> {
  if (!Number.isFinite(station) || !containsViewParameter(outline.parameter, station))
    return refuseGeometry("measurement", `station ${station} overflows inside the source parameter domain`);
  const x: number = atViewParameter(outline.parameter, station);
  return { success: true, value: valueAt(outline, station, x) };
}
