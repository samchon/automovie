import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { CERVICALE } from "../CERVICALE";

export function cervicale(measures: IAutoMovieHumanBodyMeasures): number {
  return CERVICALE * measures.stature;
}
