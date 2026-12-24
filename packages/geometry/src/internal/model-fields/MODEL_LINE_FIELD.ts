import type { IAutoMovieModelLine } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const END: ModelField.IRecord<IAutoMovieModelLine.IEnd> = {
  fields: { ...MODEL_ANCHOR_FIELD.fields, overhang: MODEL_PLACE.metres },
};

/** A line between two places. */
export const MODEL_LINE_FIELD: ModelField.IRecord<IAutoMovieModelLine> = {
  fields: {
    id: MODEL_PLACE.word,
    from: END,
    to: END,
    radius: MODEL_PLACE.metres,
    section: {
      fields: {
        width: MODEL_PLACE.metres,
        thickness: MODEL_PLACE.metres,
        across: modelAxesField(null),
      },
    },
    length: MODEL_PLACE.metres,
    color: MODEL_PLACE.word,
    roughness: MODEL_PLACE.ratio,
    density: MODEL_PLACE.ratio,
    share: MODEL_PLACE.ratio,
    matter: {
      fields: {
        stretch: { number: "N" },
        bend: { number: "kg*m3/s2" },
        twist: { number: "kg*m3/s2" },
        damping: MODEL_PLACE.ratio,
        source: MODEL_PLACE.word,
      },
    },
    deviation: MODEL_PLACE.metres,
  },
};
