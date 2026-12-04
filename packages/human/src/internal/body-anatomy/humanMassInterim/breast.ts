import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanReferenceOutlineTypes, IAutoMovieHumanTrunkBuild, IAutoMovieHumanTrunkViewLaws } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";

import { DOME } from "./DOME";

export function breast(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  laws: IAutoMovieHumanTrunkViewLaws.ILaws,
  fold: number,
): IAutoMovieHumanTrunkBuild.IMassLaw | null {
  if (measures.sex !== AutoMovieHumanSex.Female) return null;
  const v: IAutoMovieHumanReferenceOutlineTypes.IFootprint["values"] =
    AutoMovieHumanReferenceOutlines.BREAST_FOOTPRINT.values;
  const s: number = measures.stature * scale;
  const y: number = laws.chest;
  return {
    target: [
      laws.back(y) + measures.chestDepth * scale,
      y,
      (measures.bustPointWidth * scale) / 2,
    ],
    up: [0, 1, 0],
    footprint: [v.up * s, v.lateral * s, v.down * s, v.medial * s],
    profile: DOME,
    shoulder: Math.SQRT2 - 1,
    fold,
  };
}
