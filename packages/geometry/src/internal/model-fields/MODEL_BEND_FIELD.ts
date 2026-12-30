import type { IAutoMovieModelBend } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_COORDINATE_FIELD } from "./MODEL_COORDINATE_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** A length of a slender part that bends. */
export const MODEL_BEND_FIELD: ModelField.IRecord<IAutoMovieModelBend> = {
  fields: {
    id: MODEL_PLACE.word,
    part: MODEL_PLACE.part,
    start: MODEL_PLACE.metres,
    length: MODEL_PLACE.metres,
    about: modelAxesField(null),
    shortest: MODEL_PLACE.ratio,
    turn: MODEL_PLACE.degrees,
    sag: MODEL_PLACE.metres,
    stop: { fields: { point: MODEL_ANCHOR_FIELD, plane: MODEL_ANCHOR_FIELD } },
    wrap: {
      fields: {
        along: MODEL_PLACE.metres,
        across: MODEL_PLACE.metres,
        thickness: MODEL_PLACE.metres,
      },
    },
    longest: MODEL_PLACE.metres,
    halvings: MODEL_PLACE.ratio,
    held: MODEL_PLACE.ratio,
    form: {
      list: { fields: { at: MODEL_PLACE.ratio, bend: MODEL_PLACE.ratio } },
    },
    by: {
      fields: { coordinate: MODEL_COORDINATE_FIELD, full: MODEL_PLACE.own },
    },
    carries: MODEL_PLACE.parts,
  },
};
