import type { IAutoMovieModelSite } from "@automovie/interface";

import { MODEL_LAID_FIELD } from "./MODEL_LAID_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SIZE_FIELD } from "./MODEL_SIZE_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** The surface at which a site or a joint touches. */
export const MODEL_SURFACE_FIELD: ModelField.IUnion<IAutoMovieModelSite.Surface> = {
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
    span: {
      ...MODEL_LAID_FIELD.fields,
      type: MODEL_PLACE.fixed,
      length: MODEL_SIZE_FIELD,
      radius: MODEL_SIZE_FIELD,
    },
    rectangle: {
      ...MODEL_LAID_FIELD.fields,
      type: MODEL_PLACE.fixed,
      width: MODEL_SIZE_FIELD,
      depth: MODEL_SIZE_FIELD,
    },
    round: {
      ...MODEL_LAID_FIELD.fields,
      type: MODEL_PLACE.fixed,
      radius: MODEL_SIZE_FIELD,
      thickness: MODEL_SIZE_FIELD,
    },
    facing: {
      type: MODEL_PLACE.fixed,
      direction: modelAxesField(null),
      within: MODEL_PLACE.degrees,
    },
  },
};
