import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A part of a circle. */
export const MODEL_ARC_FIELD: ModelField.IRecord<IAutoMovieModelShapeTube.IArc> = {
  fields: { from: MODEL_PLACE.degrees, to: MODEL_PLACE.degrees },
};
