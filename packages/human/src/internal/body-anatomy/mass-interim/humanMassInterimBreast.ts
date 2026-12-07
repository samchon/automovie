import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanReferenceOutlineTypes,
  IAutoMovieHumanTrunkBuild,
  IAutoMovieHumanTrunkViewLaws,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT } from "../reference-outlines/HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT";
import { HUMAN_MASS_INTERIM_DOME } from "./HUMAN_MASS_INTERIM_DOME";

/**
 * The left breast's law: the AP apex at the same height as the chest tape,
 * its Z exactly half the public bust-point width and its X the back source
 * plus whole chest depth. The old relieved point's displaced X/Z is not
 * transferred. Its four footprint edges retain the reference ratios and
 * its profile today's dome. The table's lateral edge is where the skin falls back by the
 * amplitude, so it is the base's near bound (the chest wall curves away
 * beyond it). None for a man.
 *
 * @param measures The person's measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @param laws The shared source height and back line, calibration mm.
 * @param fold The fold's radius, calibration mm.
 * @returns The law, or null where there is no breast.
 */
export function humanMassInterimBreast(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
  laws: IAutoMovieHumanTrunkViewLaws.ILaws,
  fold: number,
): IAutoMovieHumanTrunkBuild.IMassLaw | null {
  if (measures.sex !== AutoMovieHumanSex.Female) return null;
  const v: IAutoMovieHumanReferenceOutlineTypes.IFootprint["values"] =
    HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT.values;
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
    profile: HUMAN_MASS_INTERIM_DOME,
    shoulder: Math.SQRT2 - 1,
    fold,
  };
}
