import type {
  IAutoMovieAffordanceContact,
  IAutoMovieAffordanceFace,
} from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SURFACE_FIELD } from "./MODEL_SURFACE_FIELD";
import type { ModelField } from "./ModelField";

/** What a joint and a site declare alike. */
export const MODEL_AFFORDANCE_FIELD: ModelField.IRecord<Pick<
  IAutoMovieAffordanceFace,
  keyof IAutoMovieAffordanceContact | "surface"
>> = {
  fields: {
    id: MODEL_PLACE.word,
    materialPart: MODEL_PLACE.part,
    gate: MODEL_PLACE.contact,
    retention: MODEL_PLACE.fixed,
    load: { number: "N" },
    symmetry: MODEL_PLACE.fixed,
    surface: MODEL_SURFACE_FIELD,
    holds: { record: "plain" },
  },
};
