import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { of } from "./of";

export function at(
  measures: IAutoMovieHumanBodyMeasures,
  height: number,
): number {
  return of(measures).at(height)[0];
}
