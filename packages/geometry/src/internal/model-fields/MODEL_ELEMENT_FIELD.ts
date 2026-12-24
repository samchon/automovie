import type { IAutoMovieModelElement } from "@automovie/interface";

import { MODEL_FRICTION_FIELD } from "./MODEL_FRICTION_FIELD";
import { MODEL_MASS_RATE_FIELD } from "./MODEL_MASS_RATE_FIELD";
import { MODEL_MATERIAL_FIELD } from "./MODEL_MATERIAL_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SHAPE_FIELD } from "./MODEL_SHAPE_FIELD";
import { MODEL_YIELD_FIELD } from "./MODEL_YIELD_FIELD";
import type { ModelField } from "./ModelField";

/** A part. */
export const MODEL_ELEMENT_FIELD: ModelField.IRecord<IAutoMovieModelElement> = {
  fields: {
    id: MODEL_PLACE.word,
    features: { entries: MODEL_PLACE.ratio },
    shape: MODEL_SHAPE_FIELD,
    material: MODEL_PLACE.word,
    drawn: MODEL_PLACE.fixed,
    envelope: MODEL_PLACE.fixed,
    color: MODEL_PLACE.word,
    opacity: MODEL_PLACE.ratio,
    roughness: MODEL_PLACE.ratio,
    density: { number: "", fields: { as: MODEL_PLACE.word } },
    mass: MODEL_PLACE.kilograms,
    massPer: MODEL_MASS_RATE_FIELD,
    leastDensity: MODEL_PLACE.density,
    share: MODEL_PLACE.ratio,
    hollow: MODEL_PLACE.metres,
    surface: MODEL_MATERIAL_FIELD,
    friction: { list: MODEL_FRICTION_FIELD },
    yields: MODEL_YIELD_FIELD,
    texture: { fields: { image: MODEL_PLACE.word, cutoff: MODEL_PLACE.ratio } },
  },
};
