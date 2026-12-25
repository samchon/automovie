import type { IAutoMovieModelUnknown } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A measure that the model finds by itself. The moves that read it decide its unit. */
export const MODEL_UNKNOWN_FIELD: ModelField.IRecord<IAutoMovieModelUnknown> = {
  fields: {
    id: MODEL_PLACE.word,
    min: MODEL_PLACE.own,
    max: MODEL_PLACE.own,
    start: MODEL_PLACE.own,
  },
};
