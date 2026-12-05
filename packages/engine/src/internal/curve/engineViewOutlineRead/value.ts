import type { IAutoMovieResult, IAutoMovieViewOutline } from "@automovie/interface";
import { AutoMovieEngineViewParameter } from "../../../geometry/AutoMovieEngineViewParameter";

import { valueAt } from "./valueAt";

/** Read the scalar value without derivatives or allocation. */
export function value(
  outline: IAutoMovieViewOutline.IOutline,
  station: number,
): IAutoMovieResult<number> {
  if (!AutoMovieEngineViewParameter.contains(outline.parameter, station))
    return {
      success: false,
      reason: `station ${station} overflows inside the source parameter domain`,
    };
  const x: number = AutoMovieEngineViewParameter.at(
    outline.parameter,
    station,
  );
  return { success: true, value: valueAt(outline, station, x) };
}
