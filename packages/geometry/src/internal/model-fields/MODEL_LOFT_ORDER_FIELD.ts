import type { IAutoMovieModelShapeLoft } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

const keys = {
  list: { fields: { at: MODEL_PLACE.ratio, enabled: MODEL_PLACE.ratio } },
} as const;

/** A common permutation of sections or corners after the dimensions bind. */
export const MODEL_LOFT_ORDER_FIELD: ModelField.IRecord<IAutoMovieModelShapeLoft.IOrder> = {
  fields: { sections: keys, knots: keys },
};
