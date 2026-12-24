import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** What a struck body sounds as, where no named class says it. */
export const MODEL_ACOUSTIC_FIELD: ModelField.IUnion<Extract<AutoMovieAcousticMaterial, object>> = {
  types: {
    substance: {
      type: MODEL_PLACE.fixed,
      youngsModulus: MODEL_PLACE.pascals,
      density: MODEL_PLACE.density,
      lossFactor: MODEL_PLACE.ratio,
      contactSeconds: MODEL_PLACE.seconds,
      slenderness: MODEL_PLACE.ratio,
    },
    modes: {
      type: MODEL_PLACE.fixed,
      modes: {
        list: {
          fields: {
            hz: MODEL_PLACE.hertz,
            decaySeconds: MODEL_PLACE.seconds,
            gain: MODEL_PLACE.ratio,
          },
        },
      },
      contactSeconds: MODEL_PLACE.seconds,
    },
  },
};
