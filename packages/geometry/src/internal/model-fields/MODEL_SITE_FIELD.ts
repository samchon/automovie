import type { IAutoMovieModelSite } from "@automovie/interface";

import { MODEL_AFFORDANCE_FIELD } from "./MODEL_AFFORDANCE_FIELD";
import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SURFACE_FIELD } from "./MODEL_SURFACE_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const SIZE: ModelField.ISlots<IAutoMovieModelSite.Size> = {
  number: "m",
  fields: {
    part: MODEL_PLACE.part,
    through: MODEL_PLACE.part,
    between: { list: MODEL_ANCHOR_FIELD },
  },
};

/** A place others touch or hold. */
export const MODEL_SITE_FIELD: ModelField.IRecord<IAutoMovieModelSite> = {
  fields: {
    ...MODEL_AFFORDANCE_FIELD.fields,
    surface: {
      types: {
        ...MODEL_SURFACE_FIELD.types,
        span: { type: MODEL_PLACE.fixed, length: SIZE, radius: SIZE },
        rectangle: { type: MODEL_PLACE.fixed, width: SIZE, depth: SIZE },
      },
    },
    at: MODEL_ANCHOR_FIELD,
    to: MODEL_ANCHOR_FIELD,
    extent: { list: modelAxesField("m") },
    outline: { list: modelAxesField("m") },
    cover: { fields: { clear: { list: { text: "parts" } } } },
    length: SIZE,
    width: SIZE,
    depth: SIZE,
    height: SIZE,
    aperture: SIZE,
    radius: SIZE,
    passes: MODEL_PLACE.fixed,
    bears: {
      fields: { rupture: MODEL_PLACE.pascals, root: MODEL_ANCHOR_FIELD },
    },
    rides: MODEL_PLACE.contact,
    beam: {
      fields: {
        length: MODEL_PLACE.metres,
        radius: MODEL_PLACE.metres,
        tip: MODEL_PLACE.metres,
        stiffness: MODEL_PLACE.pascals,
        density: MODEL_PLACE.density,
        leaves: { number: "m2" },
        drag: MODEL_PLACE.ratio,
        damping: MODEL_PLACE.ratio,
      },
    },
  },
};
