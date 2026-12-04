import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";

import { MIDPATELLA } from "./MIDPATELLA";
import { PATELLA_LENGTH } from "./PATELLA_LENGTH";

export function height(measures: IAutoMovieHumanBodyMeasures): number {
  return (
    MIDPATELLA[measures.sex === AutoMovieHumanSex.Female ? 0 : 1] *
      measures.stature +
    PATELLA_LENGTH / 2
  );
}
