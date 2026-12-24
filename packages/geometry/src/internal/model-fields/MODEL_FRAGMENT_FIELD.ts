import type { IAutoMovieModelFragment } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** What breaks off together. */
export const MODEL_FRAGMENT_FIELD: ModelField.IRecord<IAutoMovieModelFragment> = {
  fields: {
    id: MODEL_PLACE.word,
    parts: MODEL_PLACE.parts,
    each: MODEL_PLACE.fixed,
    sites: MODEL_PLACE.contacts,
  },
};
