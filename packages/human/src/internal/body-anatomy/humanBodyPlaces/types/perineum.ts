import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { PERINEUM } from "../PERINEUM";

export function perineum(measures: IAutoMovieHumanBodyMeasures): number {
  return PERINEUM * measures.stature;
}
