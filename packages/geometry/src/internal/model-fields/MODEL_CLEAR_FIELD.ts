import type { IAutoMovieModelConnection } from "@automovie/interface";

import { MODEL_PART_PATH_FIELD } from "./MODEL_PART_PATH_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** A gap kept from other parts. */
export const MODEL_CLEAR_FIELD: ModelField.IRecord<IAutoMovieModelConnection.IClear> = {
  fields: {
    parts: { list: { text: "part", fields: MODEL_PART_PATH_FIELD.fields } },
    toward: modelAxesField(null),
    gap: MODEL_PLACE.metres,
    with: MODEL_PLACE.parts,
  },
};
