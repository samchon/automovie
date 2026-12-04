import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";

import { CALF_SHARE } from "./CALF_SHARE";

export function calf(
  measures: IAutoMovieHumanBodyMeasures,
  malleolus: number,
  patella: number,
): number {
  return (
    malleolus +
    CALF_SHARE[measures.sex === AutoMovieHumanSex.Female ? 0 : 1] *
      (patella - malleolus)
  );
}
