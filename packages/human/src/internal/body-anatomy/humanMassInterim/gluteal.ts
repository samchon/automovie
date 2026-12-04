import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanReferenceOutlineTypes, IAutoMovieHumanTrunkBuild, IAutoMovieHumanTrunkSolution, IAutoMovieHumanTrunkViewLaws } from "@automovie/interface";
import { AutoMovieHumanGlutealDome } from "../../../generation/AutoMovieHumanGlutealDome";

import { glutealAmplitude } from "./glutealAmplitude";
import { DOME } from "./DOME";
import { glutealTable } from "./glutealTable";

export function gluteal(
  solution: IAutoMovieHumanTrunkSolution,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  laws: IAutoMovieHumanTrunkViewLaws.ILaws,
  fold: number,
): IAutoMovieHumanTrunkBuild.IMassLaw | null {
  if (glutealAmplitude(measures, scale) <= 0) return null;
  const l: IAutoMovieHumanTrunkSolution["landmarks"] = solution.landmarks;
  const v: IAutoMovieHumanReferenceOutlineTypes.IFootprint["values"] =
    glutealTable(measures).values;
  const s: number = measures.stature * scale;
  const width: number = (measures.hipBreadth * scale) / 2;
  return {
    target: [
      laws.back(l.buttock),
      l.buttock,
      AutoMovieHumanGlutealDome.LATERAL * width,
    ],
    up: [0, 1, 0],
    footprint: [
      v.up * s,
      v.lateral * s,
      Math.min(v.down * s, l.buttock - l.crotch),
      v.medial * s,
    ],
    profile: DOME,
    shoulder: Math.SQRT2 - 1,
    fold,
  };
}
