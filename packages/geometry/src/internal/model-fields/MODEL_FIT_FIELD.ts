import type { IAutoMovieModelFit } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** Which parts lie in one another as built. */
export const MODEL_FIT_FIELD: ModelField.IRecord<IAutoMovieModelFit.IDeclared> = {
  fields: {
    parts: MODEL_PLACE.parts,
    depth: MODEL_PLACE.metres,
    contact: modelAxesField(MODEL_PLACE.ratio.number),
  },
};
