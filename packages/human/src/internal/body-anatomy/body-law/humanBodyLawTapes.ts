import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanLegConstruction,
} from "@automovie/interface";

import { humanBodyAnatomyAdiposity } from "../body-anatomy/humanBodyAnatomyAdiposity";
import { humanBodyAnatomySexCoordinate } from "../body-anatomy/humanBodyAnatomySexCoordinate";

/**
 * Leg dimensions at the person's own stature, in millimetres.
 *
 * Both consumers construct at measured stature, so calibration scale is one.
 * The shape prior takes neutral muscularity in the absence of a lean mass input.
 */
export function humanBodyLawTapes(
  measures: IAutoMovieHumanBodyMeasures,
): IAutoMovieHumanLegConstruction.IInputs {
  return {
    calf: measures.calfCircumference,
    knee: measures.kneeCircumference,
    thigh: measures.thighCircumference,
    hip: measures.hipCircumference,
    sex: humanBodyAnatomySexCoordinate(measures),
    fat: humanBodyAnatomyAdiposity(measures),
    muscularity: 0,
    scale: 1,
    furrow: measures.glutealFurrowHeight,
  };
}
