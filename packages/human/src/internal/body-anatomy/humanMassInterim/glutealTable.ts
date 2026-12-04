import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanReferenceOutlineTypes } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";

/*
 * The gluteal footprint for the person's sex.
 */
export function glutealTable(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieHumanReferenceOutlineTypes.IFootprint {
  return measures.sex === AutoMovieHumanSex.Female
    ? AutoMovieHumanReferenceOutlines.GLUTEAL_FOOTPRINT.female
    : AutoMovieHumanReferenceOutlines.GLUTEAL_FOOTPRINT.male;
}
