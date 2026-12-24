import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

const SHARE: ModelField.IRecord<{ readonly share: number }> = {
  fields: { share: MODEL_PLACE.ratio },
};

/** A point of a part's bounds. */
export const MODEL_ALIGN_FIELD: ModelField.IRecord<NonNullable<IAutoMovieModelAnchor["align"]>> = {
  fields: { x: SHARE, y: SHARE, z: SHARE },
};
