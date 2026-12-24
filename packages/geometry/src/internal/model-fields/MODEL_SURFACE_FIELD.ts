import type { IAutoMovieAffordance } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** The surface of a contact whose sizes are numbers. */
export const MODEL_SURFACE_FIELD: ModelField.IUnion<NonNullable<IAutoMovieAffordance["surface"]>> = {
  types: {
    point: { type: MODEL_PLACE.fixed },
    line: {
      type: MODEL_PLACE.fixed,
      points: { list: modelAxesField("m") },
      closed: MODEL_PLACE.fixed,
      radius: MODEL_PLACE.metres,
    },
    patch: {
      type: MODEL_PLACE.fixed,
      outline: {
        list: { fields: { x: MODEL_PLACE.metres, z: MODEL_PLACE.metres } },
      },
    },
  },
};
