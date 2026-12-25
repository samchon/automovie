import type { IAutoMovieRigCoordinate } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A coordinate of the model's own rig, named by the joint, share or channel that has it. */
export const MODEL_COORDINATE_FIELD: ModelField.IRecord<IAutoMovieRigCoordinate> = {
  fields: { of: MODEL_PLACE.contact, axis: MODEL_PLACE.word },
};
