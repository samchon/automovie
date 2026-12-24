import type { IAutoMovieModelYield } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** How a soft part gives way. */
export const MODEL_YIELD_FIELD: ModelField.IUnion<IAutoMovieModelYield> = {
  types: {
    squeeze: {
      type: MODEL_PLACE.fixed,
      area: { number: "m2" },
      readings: {
        list: { fields: { load: { number: "N" }, depth: MODEL_PLACE.metres } },
      },
      greatest: MODEL_PLACE.metres,
      source: MODEL_PLACE.word,
    },
    sheet: {
      type: MODEL_PLACE.fixed,
      fabric: {
        fields: {
          bending: { number: "J" },
          warp: { number: "kg/s2" },
          weft: { number: "kg/s2" },
          shear: { number: "kg/s2" },
          damping: MODEL_PLACE.seconds,
        },
      },
      along: MODEL_PLACE.fixed,
      held: MODEL_PLACE.contacts,
      source: MODEL_PLACE.word,
    },
  },
};
