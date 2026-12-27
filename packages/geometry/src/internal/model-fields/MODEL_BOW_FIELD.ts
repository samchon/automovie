import type { IAutoMovieModelBow } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelPlaneField } from "./modelPlaneField";

/** A bowed way between two points. */
export const MODEL_BOW_FIELD: ModelField.IRecord<IAutoMovieModelBow> = {
  fields: { bow: modelPlaneField(), segments: MODEL_PLACE.ratio },
};
