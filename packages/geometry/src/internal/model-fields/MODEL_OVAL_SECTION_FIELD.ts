import type { IAutoMovieModelOvalSection } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** An oval section. */
export const MODEL_OVAL_SECTION_FIELD: ModelField.IRecord<IAutoMovieModelOvalSection> = {
  fields: {
    middle: { list: MODEL_PLACE.metres },
    across: MODEL_PLACE.metres,
    along: MODEL_PLACE.metres,
    perimeter: MODEL_PLACE.metres,
    ratio: MODEL_PLACE.ratio,
  },
};
