import type { IAutoMovieModelRoundSection } from "@automovie/interface";

import { MODEL_ARC_FIELD } from "./MODEL_ARC_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A round section of a loft. */
export const MODEL_ROUND_SECTION_FIELD: ModelField.IRecord<IAutoMovieModelRoundSection> = {
  fields: {
    y: MODEL_PLACE.metres,
    middle: { list: MODEL_PLACE.metres },
    radius: {
      number: "m",
      fields: { x: MODEL_PLACE.metres, z: MODEL_PLACE.metres },
    },
    segments: MODEL_PLACE.ratio,
    arc: MODEL_ARC_FIELD,
    at: {
      list: {
        fields: { angle: MODEL_PLACE.degrees, radius: MODEL_PLACE.metres },
      },
    },
  },
};
