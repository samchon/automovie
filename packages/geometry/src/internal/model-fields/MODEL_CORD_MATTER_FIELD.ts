import type { IAutoMovieModelLine } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** How the whole cross section of a line or a cord resists. */
export const MODEL_CORD_MATTER_FIELD: ModelField.IRecord<IAutoMovieModelLine.IMatter> = {
  fields: {
    stretch: { number: "N" },
    bend: { number: "kg*m3/s2" },
    twist: { number: "kg*m3/s2" },
    damping: MODEL_PLACE.ratio,
    source: MODEL_PLACE.word,
  },
};
