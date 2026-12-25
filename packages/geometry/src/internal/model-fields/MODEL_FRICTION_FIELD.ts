import type { IAutoMovieModelFriction } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A measured pair of materials. */
export const MODEL_FRICTION_FIELD: ModelField.IRecord<IAutoMovieModelFriction> = {
  fields: {
    against: MODEL_PLACE.word,
    static: MODEL_PLACE.ratio,
    kinetic: MODEL_PLACE.ratio,
    source: MODEL_PLACE.word,
  },
};
