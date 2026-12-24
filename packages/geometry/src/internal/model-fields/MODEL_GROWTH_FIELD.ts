import type { IAutoMovieModelShapeGrowth } from "@automovie/interface";

import { MODEL_LIMB_FIELD } from "./MODEL_LIMB_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_PULL_FIELD } from "./MODEL_PULL_FIELD";
import type { ModelField } from "./ModelField";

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
      list: { fields: { ...MODEL_LIMB_FIELD.fields, sides: MODEL_PLACE.ratio } },
    },
    pull: MODEL_PULL_FIELD,
  },
};
