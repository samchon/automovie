import type { IAutoMovieModelForming } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_COORDINATE_FIELD } from "./MODEL_COORDINATE_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SHAPE_FIELD } from "./MODEL_SHAPE_FIELD";
import type { ModelField } from "./ModelField";

/** A part that a coordinate carries from one shape to another. */
export const MODEL_FORMING_FIELD: ModelField.IRecord<IAutoMovieModelForming> = {
  fields: {
    id: MODEL_PLACE.word,
    part: MODEL_PLACE.part,
    by: MODEL_COORDINATE_FIELD,
    rows: {
      list: {
        fields: {
          at: MODEL_PLACE.own,
          shape: MODEL_SHAPE_FIELD,
          sites: {
            list: {
              fields: { site: MODEL_PLACE.contact, at: MODEL_ANCHOR_FIELD },
            },
          },
        },
      },
    },
  },
};
