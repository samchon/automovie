import type { IAutoMovieModelPoint } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** A stated or an anchored point. */
export const MODEL_POINT_FIELD: ModelField.IRecord<IAutoMovieModelPoint> = {
  fields: { ...MODEL_ANCHOR_FIELD.fields, ...modelAxesField("m").fields },
};
