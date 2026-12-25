import type { IAutoMovieModelLight } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** What every light states. No unit of a dimension is one of brightness. */
const LIGHT = {
  type: MODEL_PLACE.fixed,
  id: MODEL_PLACE.word,
  at: MODEL_ANCHOR_FIELD,
  color: { record: "plain" },
  intensity: MODEL_PLACE.own,
  castShadow: MODEL_PLACE.fixed,
  shadow: { record: "plain" },
} as const;

/** How the light of one place differs by direction. */
const PATTERN = {
  distribution: { record: "plain" },
  picture: { record: "plain" },
} as const;

/** A light that a part carries. */
export const MODEL_LIGHT_FIELD: ModelField.IUnion<IAutoMovieModelLight> = {
  types: {
    point: { ...LIGHT, ...PATTERN, range: MODEL_PLACE.metres },
    spot: {
      ...LIGHT,
      ...PATTERN,
      range: MODEL_PLACE.metres,
      coneAngle: MODEL_PLACE.degrees,
      innerConeAngle: MODEL_PLACE.degrees,
    },
    area: { ...LIGHT, width: MODEL_PLACE.metres, height: MODEL_PLACE.metres },
  },
};
