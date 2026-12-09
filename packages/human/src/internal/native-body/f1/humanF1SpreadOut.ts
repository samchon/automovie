import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { stretchHumanCutterMouth } from "../section-offset/stretchHumanCutterMouth";

/** Stretch an F1 cutter mouth interval via `stretchHumanCutterMouth`. */
export function humanF1SpreadOut(
  family: IAutoMovieHumanConicLoft.IFamily,
  mouth: number,
  mm: number,
): IAutoMovieHumanConicLoft.IFamily {
  return stretchHumanCutterMouth(family, mouth, mm);
}
