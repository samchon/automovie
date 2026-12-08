import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanReferenceOutlineTypes,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkSolution,
  IAutoMovieHumanTrunkViewLaws,
} from "@automovie/interface";

import { HUMAN_GLUTEAL_DOME_LATERAL } from "../../trunk/gluteal-dome/HUMAN_GLUTEAL_DOME_LATERAL";
import { HUMAN_MASS_INTERIM_DOME } from "./HUMAN_MASS_INTERIM_DOME";
import { humanMassInterimGlutealAmplitude } from "./humanMassInterimGlutealAmplitude";
import { humanMassInterimGlutealTable } from "./humanMassInterimGlutealTable";

/**
 * The left gluteal mass's law: its target the gluteal apex (the trunk's
 * back line at the buttock point's height, `AutoMovieHumanTrunkLaws`),
 * across at today's apex share of the same public hip half breadth
 * (`AutoMovieHumanGlutealDome.LATERAL`), its four edges from the
 * reference set's footprint for the sex scaled by stature, the lower edge
 * cut off at crotch height as a retained internal module footprint. This is
 * not the public lowest gluteal-furrow datum or an anatomical fold claim;
 * actual contact is read from the same trunk-plus-leg parent source.
 *
 * @param solution The old trunk's solve, for the retained buttock/crotch heights only.
 * @param measures The person's measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @param laws The trunk's laws, for the back line.
 * @param fold The fold's radius, calibration mm.
 * @returns The law, or null where the amplitude leaves none.
 */
export function humanMassInterimGluteal(
  solution: IAutoMovieHumanTrunkSolution,
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  laws: IAutoMovieHumanTrunkViewLaws.ILaws,
  fold: number,
): IAutoMovieHumanTrunkBuild.IMassLaw | null {
  if (humanMassInterimGlutealAmplitude(measures, scale) <= 0) return null;
  const l: IAutoMovieHumanTrunkSolution["landmarks"] = solution.landmarks;
  const v: IAutoMovieHumanReferenceOutlineTypes.IFootprint["values"] =
    humanMassInterimGlutealTable(measures).values;
  const s: number = measures.stature * scale;
  const width: number = (measures.hipBreadth * scale) / 2;
  return {
    target: [
      laws.back(l.buttock),
      l.buttock,
      HUMAN_GLUTEAL_DOME_LATERAL * width,
    ],
    up: [0, 1, 0],
    footprint: [
      v.up * s,
      v.lateral * s,
      Math.min(v.down * s, l.buttock - l.crotch),
      v.medial * s,
    ],
    profile: HUMAN_MASS_INTERIM_DOME,
    shoulder: Math.SQRT2 - 1,
    fold,
  };
}
