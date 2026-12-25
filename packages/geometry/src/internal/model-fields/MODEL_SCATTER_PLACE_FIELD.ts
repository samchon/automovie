import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** Where scattered copies stand: round an axis, on twigs or over a surface. */
export const MODEL_SCATTER_PLACE_FIELD: ModelField.IUnion<IAutoMovieModelShapePattern.IScatter["place"]> = {
  types: {
    rosette: {
      type: MODEL_PLACE.fixed,
      at: MODEL_ANCHOR_FIELD,
      count: MODEL_PLACE.ratio,
      divergence: MODEL_PLACE.degrees,
      radius: {
        fields: { inner: MODEL_PLACE.metres, outer: MODEL_PLACE.metres },
      },
      pitch: {
        fields: { inner: MODEL_PLACE.degrees, outer: MODEL_PLACE.degrees },
      },
      size: { fields: { inner: MODEL_PLACE.ratio, outer: MODEL_PLACE.ratio } },
    },
    twigs: {
      type: MODEL_PLACE.fixed,
      part: MODEL_PLACE.part,
      limb: MODEL_PLACE.word,
      count: MODEL_PLACE.ratio,
      start: MODEL_PLACE.ratio,
      pitch: MODEL_PLACE.degrees,
      scaled: MODEL_PLACE.fixed,
    },
    cover: {
      type: MODEL_PLACE.fixed,
      part: MODEL_PLACE.part,
      index: MODEL_PLACE.ratio,
      pitch: MODEL_PLACE.degrees,
    },
  },
};
