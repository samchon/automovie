import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A part inside an assembly: the first name is this model's own. */
export const MODEL_PART_PATH_FIELD: ModelField.IRecord<IAutoMovieModelAnchor.IPart> = {
  fields: {
    path: { list: MODEL_PLACE.word, head: MODEL_PLACE.part },
    feature: { number: "", text: "word" },
  },
};
