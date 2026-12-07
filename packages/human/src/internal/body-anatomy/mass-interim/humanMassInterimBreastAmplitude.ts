import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT } from "../reference-outlines/HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT";

/**
 * The breast's retained bare-wall setback, calibration mm: the reference set's projection
 * of the bust point over the chest wall's line, per stature; none for a
 * man (the reading finds no mass on the men's chests). It sizes the bare
 * wall only; the actual mass amplitude is the AP apex minus its own local
 * source wall, not this difference between whole-depth boxes.
 *
 * @param measures The person's measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @returns The retained bare-wall setback, mm, zero where there is no breast.
 */
export function humanMassInterimBreastAmplitude(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): number {
  if (measures.sex !== AutoMovieHumanSex.Female) return 0;
  return (
    HUMAN_REFERENCE_OUTLINES_BREAST_FOOTPRINT.values.amplitude *
    measures.stature *
    scale
  );
}
