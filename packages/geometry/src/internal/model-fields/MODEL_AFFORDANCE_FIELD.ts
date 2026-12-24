import type { IAutoMovieAffordance } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SURFACE_FIELD } from "./MODEL_SURFACE_FIELD";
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
  | "surfaceFrame"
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
    footrests: {
      fields: { left: MODEL_PLACE.contact, right: MODEL_PLACE.contact },
    },
    handholds: {
      fields: { left: MODEL_PLACE.contact, right: MODEL_PLACE.contact },
    },
    gate: MODEL_PLACE.contact,
    retention: MODEL_PLACE.fixed,
    load: { number: "N" },
    direction: MODEL_PLACE.fixed,
    symmetry: MODEL_PLACE.fixed,
    surface: MODEL_SURFACE_FIELD,
    surfaceFrame: {
      fields: {
        position: modelAxesField("m"),
        rotation: {
          fields: {
            x: MODEL_PLACE.ratio,
            y: MODEL_PLACE.ratio,
            z: MODEL_PLACE.ratio,
            w: MODEL_PLACE.ratio,
          },
        },
      },
    },
    holds: { record: "plain" },
  },
};
