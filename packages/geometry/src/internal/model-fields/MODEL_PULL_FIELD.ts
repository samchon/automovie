import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** What turns limbs as they grow. */
export const MODEL_PULL_FIELD: ModelField.IRecord<IAutoMovieModelShapePattern.IPull> = {
  fields: { direction: modelAxesField(null), strength: MODEL_PLACE.degrees },
};
