import type { IAutoMovieSweepSection } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelPlaneField } from "./modelPlaneField";

/** A closed section a sweep carries. */
export const MODEL_SWEEP_SECTION_FIELD: ModelField.IRecord<IAutoMovieSweepSection> = {
  fields: {
    type: MODEL_PLACE.fixed,
    right: MODEL_PLACE.metres,
    up: MODEL_PLACE.metres,
    left: MODEL_PLACE.metres,
    down: MODEL_PLACE.metres,
    exponents: {
      fields: {
        upperRight: MODEL_PLACE.ratio,
        upperLeft: MODEL_PLACE.ratio,
        lowerLeft: MODEL_PLACE.ratio,
        lowerRight: MODEL_PLACE.ratio,
      },
    },
    centre: modelPlaneField(),
    points: { list: modelPlaneField() },
    radii: { list: MODEL_PLACE.metres },
    segments: {
      list: {
        fields: {
          kind: MODEL_PLACE.fixed,
          p0: modelPlaneField(),
          p1: modelPlaneField(),
          p2: modelPlaneField(),
          p3: modelPlaneField(),
          weight: MODEL_PLACE.ratio,
          startSharpness: MODEL_PLACE.ratio,
        },
      },
    },
    parameterization: MODEL_PLACE.fixed,
  },
};
