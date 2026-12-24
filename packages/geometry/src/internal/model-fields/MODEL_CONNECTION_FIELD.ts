import type { IAutoMovieModelConnection } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_CLEAR_FIELD } from "./MODEL_CLEAR_FIELD";
import type { ModelField } from "./ModelField";

/** A part placed on another. */
export const MODEL_CONNECTION_FIELD: ModelField.IRecord<IAutoMovieModelConnection> = {
  fields: {
    parent: MODEL_ANCHOR_FIELD,
    child: MODEL_ANCHOR_FIELD,
    clear: MODEL_CLEAR_FIELD,
  },
};
