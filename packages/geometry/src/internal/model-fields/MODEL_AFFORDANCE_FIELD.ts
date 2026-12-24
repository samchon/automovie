import type { IAutoMovieAffordance } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** What a joint and a site declare alike. */
export const MODEL_AFFORDANCE_FIELD: ModelField.IRecord<Pick<
  IAutoMovieAffordance,
  | "id"
  | "grip"
  | "materialPart"
  | "back"
  | "workingSeat"
  | "astride"
  | "mount"
  | "footrests"
  | "handholds"
  | "gate"
  | "retention"
  | "load"
  | "direction"
  | "symmetry"
  | "surface"
  | "holds"
>> = {
  fields: {
    id: MODEL_PLACE.word,
    grip: MODEL_PLACE.fixed,
    materialPart: MODEL_PLACE.part,
    back: MODEL_PLACE.metres,
    workingSeat: MODEL_PLACE.fixed,
    astride: MODEL_PLACE.fixed,
    mount: MODEL_PLACE.fixed,
    footrests: { fields: { left: MODEL_PLACE.contact, right: MODEL_PLACE.contact } },
    handholds: { fields: { left: MODEL_PLACE.contact, right: MODEL_PLACE.contact } },
    gate: MODEL_PLACE.contact,
    retention: MODEL_PLACE.fixed,
    load: { number: "N" },
    direction: MODEL_PLACE.fixed,
    symmetry: MODEL_PLACE.fixed,
    surface: {
      types: {
        point: { type: MODEL_PLACE.fixed },
        line: {
          type: MODEL_PLACE.fixed,
          points: { list: modelAxesField("m") },
          closed: MODEL_PLACE.fixed,
          radius: MODEL_PLACE.metres,
        },
        patch: {
          type: MODEL_PLACE.fixed,
          outline: { list: { fields: { x: MODEL_PLACE.metres, z: MODEL_PLACE.metres } } },
        },
      },
    },
    holds: { record: "plain" },
  },
};
