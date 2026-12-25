import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** Limbs that a limb, or the origin of a growth, bears. */
export const MODEL_BEARING_FIELD: ModelField.IRecord<IAutoMovieModelShapePattern.IBearing> = {
  fields: {
    id: MODEL_PLACE.word,
    limb: MODEL_PLACE.word,
    count: MODEL_PLACE.ratio,
    start: MODEL_PLACE.ratio,
    end: MODEL_PLACE.ratio,
    angle: MODEL_PLACE.degrees,
    radius: MODEL_PLACE.ratio,
    size: MODEL_PLACE.ratio,
    shorter: MODEL_PLACE.ratio,
    around: { fields: { from: MODEL_PLACE.degrees, step: MODEL_PLACE.degrees } },
    chance: MODEL_PLACE.ratio,
    vary: {
      fields: {
        size: MODEL_PLACE.ratio,
        angle: MODEL_PLACE.degrees,
        turn: MODEL_PLACE.degrees,
      },
    },
  },
};
