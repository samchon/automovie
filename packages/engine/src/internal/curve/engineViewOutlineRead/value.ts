import type { IAutoMovieResult, IAutoMovieViewOutline } from "@automovie/interface";

import { valueAt } from "./valueAt";
import { at as atViewParameter } from "../engineViewParameter/at";
import { contains as containsViewParameter } from "../engineViewParameter/contains";

/** Read the scalar value without derivatives or allocation. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieResult<number> {
  if (!containsViewParameter(outline.parameter, station))
    return {
      success: false,
      reason: `station ${station} overflows inside the source parameter domain`,
    };
  const x: number = atViewParameter(
    outline.parameter,
    station,
  );
  return { success: true, value: valueAt(outline, station, x) };
}
