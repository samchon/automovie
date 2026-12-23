import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { F_AVERAGE_PARAMETERS } from "./F_AVERAGE_PARAMETERS";

/**
 * The woman whose drawing stands behind the `f-drawn` capture subjects. The
 * girths and the height of the notch were taped on her skin. The average woman
 * gives the measures that were not taken.
 */
export const F1_PARAMETERS: IAutoMovieHumanParameters = {
  ...F_AVERAGE_PARAMETERS,
  body: {
    anatomy: {
      ...F_AVERAGE_PARAMETERS.body.anatomy,
      suprasternaleHeight: 1410,
      chestCircumference: 837.9,
      underbustCircumference: 746.7,
      waistCircumference: 672.2,
      hipCircumference: 987,
      neckBaseCircumference: 401.1,
      neckCircumference: 352.1,
      axillaryArmCircumference: 293.5,
      upperArmCircumference: 262.4,
      elbowCircumference: 226,
      forearmCircumference: 235.2,
      wristCircumference: 140.7,
      thighCircumference: 603.7,
      lowerThighCircumference: 380.8,
      kneeCircumference: 347.5,
      calfCircumference: 346.1,
      ankleCircumference: 207.4,
    },
  },
};
