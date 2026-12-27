import type { IAutoMovieModelSite } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A length of a contact, or what gives it. */
export const MODEL_SIZE_FIELD: ModelField.ISlots<IAutoMovieModelSite.Size> = {
  number: "m",
  fields: {
    part: MODEL_PLACE.part,
    through: MODEL_PLACE.part,
    between: { list: MODEL_ANCHOR_FIELD },
  },
};
