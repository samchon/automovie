import type { IAutoMovieModelLengthShare } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A length, or a share of another. */
export const MODEL_LENGTH_FIELD: ModelField.ISlots<number | IAutoMovieModelLengthShare> = {
  number: "m",
  fields: { share: MODEL_PLACE.ratio },
};
