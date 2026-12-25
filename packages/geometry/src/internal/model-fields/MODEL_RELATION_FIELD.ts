import type { IAutoMovieModelRelation } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const THING: ModelField.ISlots<IAutoMovieModelRelation.Thing> = {
  text: "part",
  fields: {
    part: MODEL_PLACE.part,
    end: MODEL_PLACE.fixed,
    site: MODEL_PLACE.contact,
  },
};

const POSES: ModelField<NonNullable<IAutoMovieModelRelation["poses"]>> = {
  list: {
    list: {
      fields: { joint: MODEL_PLACE.contact, at: { list: MODEL_PLACE.own } },
    },
  },
};

/** What holds between parts and sites. */
export const MODEL_RELATION_FIELD: ModelField.IUnion<IAutoMovieModelRelation> = {
  types: {
    above: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      distance: MODEL_PLACE.metres,
      poses: POSES,
    },
    apart: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      from: { list: THING },
      distance: MODEL_PLACE.metres,
      poses: POSES,
    },
    clear: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      normal: modelAxesField(null),
      offset: MODEL_PLACE.metres,
      of: MODEL_PLACE.part,
      distance: MODEL_PLACE.metres,
      poses: POSES,
    },
    inside: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      of: MODEL_PLACE.part,
      margin: MODEL_PLACE.metres,
      poses: POSES,
    },
    on: {
      type: MODEL_PLACE.fixed,
      things: { list: THING },
      of: MODEL_PLACE.part,
      margin: MODEL_PLACE.metres,
      poses: POSES,
    },
  },
};
