import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_SUPRAPATELLA_MIDPATELLA } from "./HUMAN_SUPRAPATELLA_MIDPATELLA";
import { HUMAN_SUPRAPATELLA_PATELLA_LENGTH } from "./HUMAN_SUPRAPATELLA_PATELLA_LENGTH";

/**
 * The suprapatella's height above the floor.
 *
 * @param measures A person's resolved measures, for stature and sex.
 * @returns Height, mm.
 */
export function humanSuprapatellaHeight(
  measures: IAutoMovieHumanBodyMeasures,
): number {
  return (
    HUMAN_SUPRAPATELLA_MIDPATELLA[measures.sex === AutoMovieHumanSex.Female ? 0 : 1] *
      measures.stature +
    HUMAN_SUPRAPATELLA_PATELLA_LENGTH / 2
  );
}
