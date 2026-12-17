import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

import { humanMassInterimGlutealTable } from "./humanMassInterimGlutealTable";

/**
 * The gluteal mass's retained bare-wall setback, calibration mm: the reference set's
 * projection of the buttock's most posterior point over the sacral wall's
 * line, per stature, women and men apart. Actual mass amplitude is solved
 * separately from the declared posterior apex and its local source wall.
 *
 * @param measures The person's measures, world mm.
 * @param scale Calibration millimetres per world millimetre.
 * @returns The retained bare-wall setback, mm.
 */
export function humanMassInterimGlutealAmplitude(
  measures: IAutoMovieHumanBodyMeasures,
  scale: number,
): number {
  return humanMassInterimGlutealTable(measures).values.amplitude *
    measures.stature *
    scale;
}
