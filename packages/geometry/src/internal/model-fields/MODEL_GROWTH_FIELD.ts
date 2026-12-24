import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** A grown stem with its limbs. A level's lengths are in the preset's own unit. */
export const MODEL_GROWTH_FIELD: ModelField.IRecord<IAutoMovieModelShapeGrowth> = {
  fields: {
    type: MODEL_PLACE.fixed,
    seed: MODEL_PLACE.ratio,
    height: MODEL_PLACE.metres,
    radius: MODEL_PLACE.metres,
    width: MODEL_PLACE.metres,
    habit: MODEL_PLACE.fixed,
    levels: {
      list: {
        fields: {
          length: MODEL_PLACE.own,
          radius: MODEL_PLACE.own,
          taper: MODEL_PLACE.ratio,
          gnarl: MODEL_PLACE.degrees,
          twist: MODEL_PLACE.degrees,
          sections: MODEL_PLACE.ratio,
          bears: {
            fields: { count: MODEL_PLACE.ratio, start: MODEL_PLACE.ratio, angle: MODEL_PLACE.degrees },
          },
          sides: MODEL_PLACE.ratio,
        },
      },
    },
    pull: { fields: { direction: modelAxesField(null), strength: MODEL_PLACE.degrees } },
  },
};
