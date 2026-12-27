import type { IAutoMovieModelSite } from "@automovie/interface";

import { MODEL_AFFORDANCE_FIELD } from "./MODEL_AFFORDANCE_FIELD";
import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SIZE_FIELD } from "./MODEL_SIZE_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** A place others touch or hold. */
export const MODEL_SITE_FIELD: ModelField.IRecord<IAutoMovieModelSite> = {
  fields: {
    ...MODEL_AFFORDANCE_FIELD.fields,
    at: MODEL_ANCHOR_FIELD,
    to: MODEL_ANCHOR_FIELD,
    extent: { list: modelAxesField("m") },
    outline: { list: modelAxesField("m") },
    cover: { fields: { clear: { list: { text: "parts" } } } },
    length: MODEL_SIZE_FIELD,
    width: MODEL_SIZE_FIELD,
    depth: MODEL_SIZE_FIELD,
    height: MODEL_SIZE_FIELD,
    aperture: MODEL_SIZE_FIELD,
    radius: MODEL_SIZE_FIELD,
    passes: MODEL_PLACE.fixed,
    bears: {
      fields: { rupture: MODEL_PLACE.pascals, root: MODEL_ANCHOR_FIELD },
    },
    rides: MODEL_PLACE.contact,
  },
};
