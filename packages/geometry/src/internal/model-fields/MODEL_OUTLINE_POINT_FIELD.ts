import type { IAutoMovieModelOutlinePoint } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_BOW_FIELD } from "./MODEL_BOW_FIELD";
import { MODEL_ELLIPTIC_ARC_FIELD } from "./MODEL_ELLIPTIC_ARC_FIELD";
import type { ModelField } from "./ModelField";
import { modelPlaneField } from "./modelPlaneField";

/** A corner, an arc or a bowed way of an outline. */
export const MODEL_OUTLINE_POINT_FIELD: ModelField.IRecord<IAutoMovieModelOutlinePoint> = {
  fields: {
    ...modelPlaneField().fields,
    ...MODEL_ELLIPTIC_ARC_FIELD.fields,
    ...MODEL_BOW_FIELD.fields,
    ...MODEL_ANCHOR_FIELD.fields,
  },
};
