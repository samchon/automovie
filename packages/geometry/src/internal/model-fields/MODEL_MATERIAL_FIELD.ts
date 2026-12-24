import type { AutoMovieModelMaterial } from "@automovie/interface";

import { MODEL_ACOUSTIC_FIELD } from "./MODEL_ACOUSTIC_FIELD";
import { MODEL_FRICTION_FIELD } from "./MODEL_FRICTION_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** A named or a declared substance. */
export const MODEL_MATERIAL_FIELD: ModelField.ISlots<AutoMovieModelMaterial> = {
  text: "word",
  fields: {
    id: MODEL_PLACE.word,
    density: {
      fields: { value: MODEL_PLACE.density, source: MODEL_PLACE.word },
    },
    friction: { list: MODEL_FRICTION_FIELD },
    acoustic: MODEL_ACOUSTIC_FIELD,
    scraping: {
      fields: { power: MODEL_PLACE.ratio, source: MODEL_PLACE.word },
    },
    appearance: {
      fields: {
        color: MODEL_PLACE.word,
        metallic: MODEL_PLACE.ratio,
        roughness: MODEL_PLACE.ratio,
        source: MODEL_PLACE.word,
      },
    },
  },
};
