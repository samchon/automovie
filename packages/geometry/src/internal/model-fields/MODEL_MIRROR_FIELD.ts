import type { IAutoMovieModelMirror } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** One side that is the mirror image of another. */
export const MODEL_MIRROR_FIELD: ModelField.IRecord<IAutoMovieModelMirror> = {
  fields: {
    id: MODEL_PLACE.word,
    across: MODEL_PLACE.fixed,
    at: MODEL_PLACE.metres,
    pairs: { entries: MODEL_PLACE.word },
  },
};
