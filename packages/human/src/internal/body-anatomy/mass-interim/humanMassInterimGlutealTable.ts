import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanReferenceOutlineTypes,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_REFERENCE_OUTLINES_GLUTEAL_FOOTPRINT } from "../reference-outlines/HUMAN_REFERENCE_OUTLINES_GLUTEAL_FOOTPRINT";

/**
 * The gluteal footprint for the person's sex.
 */
export function humanMassInterimGlutealTable(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieHumanReferenceOutlineTypes.IFootprint {
  return measures.sex === AutoMovieHumanSex.Female
    ? HUMAN_REFERENCE_OUTLINES_GLUTEAL_FOOTPRINT.female
    : HUMAN_REFERENCE_OUTLINES_GLUTEAL_FOOTPRINT.male;
}
