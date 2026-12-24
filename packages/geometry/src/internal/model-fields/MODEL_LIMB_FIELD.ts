import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import { MODEL_BEARING_FIELD } from "./MODEL_BEARING_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** One kind of limb. Its length is in the unit of the growth that has it. */
export const MODEL_LIMB_FIELD: ModelField.IRecord<IAutoMovieModelShapePattern.IRoundLimb> = {
  fields: {
    length: MODEL_PLACE.own,
    taper: MODEL_PLACE.ratio,
    gnarl: MODEL_PLACE.degrees,
    twist: MODEL_PLACE.degrees,
    sections: MODEL_PLACE.ratio,
    bears: { list: MODEL_BEARING_FIELD },
    sides: MODEL_PLACE.ratio,
  },
};
