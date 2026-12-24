import type { IAutoMovieAffordanceSurface } from "@automovie/interface";

import { MODEL_LAID_FIELD } from "./MODEL_LAID_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** The surface of a contact whose sizes are numbers. */
export const MODEL_SURFACE_FIELD: ModelField.IUnion<IAutoMovieAffordanceSurface> = {
  types: {
    point: { ...MODEL_LAID_FIELD.fields, type: MODEL_PLACE.fixed },
    line: {
      ...MODEL_LAID_FIELD.fields,
      type: MODEL_PLACE.fixed,
      points: { list: modelAxesField("m") },
      closed: MODEL_PLACE.fixed,
      radius: MODEL_PLACE.metres,
    },
    patch: {
      ...MODEL_LAID_FIELD.fields,
      type: MODEL_PLACE.fixed,
      outline: {
        list: { fields: { x: MODEL_PLACE.metres, z: MODEL_PLACE.metres } },
      },
    },
  },
};
