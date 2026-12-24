import type { IAutoMovieModelCourseLine } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A straight course. */
export const MODEL_COURSE_LINE_FIELD: ModelField.IRecord<IAutoMovieModelCourseLine> = {
  fields: {
    type: MODEL_PLACE.fixed,
    along: MODEL_PLACE.fixed,
    align: MODEL_PLACE.fixed,
    length: MODEL_PLACE.metres,
    space: { fields: { octave: MODEL_PLACE.ratio } },
  },
};
