import type { IAutoMovieModelMassRate } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** Mass by length or by area. */
export const MODEL_MASS_RATE_FIELD: ModelField.IRecord<IAutoMovieModelMassRate> = {
  fields: {
    metre: { number: "kg/m" },
    along: MODEL_PLACE.fixed,
    squareMetre: { number: "kg/m2" },
    across: MODEL_PLACE.fixed,
  },
};
