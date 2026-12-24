import type { IAutoMovieModelShapeFoliage } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** Blades set round an axis, on twigs or over a surface. */
export const MODEL_FOLIAGE_FIELD: ModelField.IRecord<IAutoMovieModelShapeFoliage> = {
  fields: {
    type: MODEL_PLACE.fixed,
    seed: MODEL_PLACE.ratio,
    blade: {
      fields: {
        length: MODEL_PLACE.metres,
        widths: { list: { fields: { at: MODEL_PLACE.ratio, width: MODEL_PLACE.metres } } },
        bend: MODEL_PLACE.degrees,
        cup: { number: "1/m" },
        twist: MODEL_PLACE.degrees,
        crossed: MODEL_PLACE.fixed,
        rows: MODEL_PLACE.ratio,
      },
    },
    place: {
      types: {
        rosette: {
          type: MODEL_PLACE.fixed,
          at: MODEL_ANCHOR_FIELD,
          count: MODEL_PLACE.ratio,
          divergence: MODEL_PLACE.degrees,
          radius: { fields: { inner: MODEL_PLACE.metres, outer: MODEL_PLACE.metres } },
          pitch: { fields: { inner: MODEL_PLACE.degrees, outer: MODEL_PLACE.degrees } },
          size: { fields: { inner: MODEL_PLACE.ratio, outer: MODEL_PLACE.ratio } },
        },
        twigs: {
          type: MODEL_PLACE.fixed,
          part: MODEL_PLACE.part,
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
    },
    vary: {
      fields: {
        size: MODEL_PLACE.ratio,
        bend: MODEL_PLACE.degrees,
        pitch: MODEL_PLACE.degrees,
        turn: MODEL_PLACE.degrees,
        tone: MODEL_PLACE.ratio,
      },
    },
    shade: { fields: { cell: MODEL_PLACE.metres } },
    stem: {
      fields: {
        length: MODEL_PLACE.metres,
        radius: MODEL_PLACE.metres,
        tip: MODEL_PLACE.metres,
        stiffness: MODEL_PLACE.pascals,
        density: MODEL_PLACE.density,
        damping: MODEL_PLACE.ratio,
      },
    },
  },
};
