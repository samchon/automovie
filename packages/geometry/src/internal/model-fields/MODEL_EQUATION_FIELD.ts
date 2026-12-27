import type { IAutoMovieModelEquation } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** What two places of a model satisfy. */
export const MODEL_EQUATION_FIELD: ModelField.IUnion<IAutoMovieModelEquation> = {
  types: {
    meet: {
      type: MODEL_PLACE.fixed,
      of: MODEL_ANCHOR_FIELD,
      with: MODEL_ANCHOR_FIELD,
    },
    distance: {
      type: MODEL_PLACE.fixed,
      of: MODEL_ANCHOR_FIELD,
      from: MODEL_ANCHOR_FIELD,
      distance: MODEL_PLACE.metres,
    },
    on: {
      type: MODEL_PLACE.fixed,
      of: MODEL_ANCHOR_FIELD,
      plane: MODEL_ANCHOR_FIELD,
      height: MODEL_PLACE.metres,
    },
    angle: {
      type: MODEL_PLACE.fixed,
      of: MODEL_ANCHOR_FIELD,
      to: MODEL_ANCHOR_FIELD,
      angle: MODEL_PLACE.degrees,
    },
    parallel: {
      type: MODEL_PLACE.fixed,
      of: MODEL_ANCHOR_FIELD,
      to: MODEL_ANCHOR_FIELD,
    },
  },
};
