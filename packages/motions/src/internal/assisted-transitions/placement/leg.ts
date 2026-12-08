import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { ICoordinate } from "./ICoordinate";
import { coordinate } from "./coordinate";

/**
 * A borne leg's coordinate within its joint's range, or fixed where it has none.
 */
export function leg(
  range: IAutoMovieAngleRange | undefined,
  start: number,
): ICoordinate {
  const { min, max }: IAutoMovieAngleRange = range ?? {
    min: start,
    max: start,
  };
  return coordinate(start, min, max, max - min);
}
