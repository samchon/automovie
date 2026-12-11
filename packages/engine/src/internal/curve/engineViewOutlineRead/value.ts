import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type {
  IAutoMovieResult,
  IAutoMovieViewOutline,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { at as atViewParameter } from "../engineViewParameter/at";
import { contains as containsViewParameter } from "../engineViewParameter/contains";
import { valueAt } from "./valueAt";

/** Read the scalar value without derivatives or allocation. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieResult<number, IAutoMovieGeometryError> {
  if (!containsViewParameter(outline.parameter, station))
    return refuseGeometry("measurement", `station ${station} overflows inside the source parameter domain`);
  const x: number = atViewParameter(outline.parameter, station);
  return { success: true, value: valueAt(outline, station, x) };
}
