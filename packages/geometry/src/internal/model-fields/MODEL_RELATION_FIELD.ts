import type { IAutoMovieModelRelation } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

const THING: ModelField.ISlots<IAutoMovieModelRelation.Thing> = {
  text: "part",
  fields: {
    part: MODEL_PLACE.part,
    end: MODEL_PLACE.fixed,
    site: MODEL_PLACE.contact,
  },
};

/** What holds between parts and sites. */
export const MODEL_RELATION_FIELD: ModelField.IUnion<IAutoMovieModelRelation> = {
  types: {
    above: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      distance: MODEL_PLACE.metres,
    },
    apart: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      from: { list: THING },
      distance: MODEL_PLACE.metres,
    },
    inside: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      of: MODEL_PLACE.part,
      margin: MODEL_PLACE.metres,
    },
    on: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      of: MODEL_PLACE.part,
      margin: MODEL_PLACE.metres,
    },
  },
};
