import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** The limbs of one level. Their lengths are in the unit of the growth that has them. */
export const MODEL_LIMB_FIELD: ModelField.IRecord<IAutoMovieModelShapePattern.ILevel> = {
  fields: {
    length: MODEL_PLACE.own,
    radius: MODEL_PLACE.own,
    taper: MODEL_PLACE.ratio,
    gnarl: MODEL_PLACE.degrees,
    twist: MODEL_PLACE.degrees,
    sections: MODEL_PLACE.ratio,
    bears: {
      fields: {
        count: MODEL_PLACE.ratio,
        start: MODEL_PLACE.ratio,
        angle: MODEL_PLACE.degrees,
        shorter: MODEL_PLACE.ratio,
      },
    },
    goesOn: MODEL_PLACE.fixed,
    sides: MODEL_PLACE.ratio,
  },
};
