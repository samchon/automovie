import type { IAutoMovieModelOutput } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** What a channel of the rig moves in the picture. */
export const MODEL_OUTPUT_FIELD: ModelField.IRecord<IAutoMovieModelOutput.IDeclared> = {
  fields: {
    channel: MODEL_PLACE.word,
    factor: MODEL_PLACE.own,
    rest: MODEL_PLACE.ratio,
    to: {
      types: {
        morph: { type: MODEL_PLACE.fixed, target: MODEL_PLACE.word },
        material: {
          type: MODEL_PLACE.fixed,
          material: MODEL_PLACE.word,
          property: MODEL_PLACE.fixed,
        },
        light: {
          type: MODEL_PLACE.fixed,
          light: MODEL_PLACE.word,
          property: MODEL_PLACE.fixed,
        },
        scale: {
          type: MODEL_PLACE.fixed,
          part: MODEL_PLACE.part,
          axis: MODEL_PLACE.fixed,
        },
        fill: {
          type: MODEL_PLACE.fixed,
          part: MODEL_PLACE.part,
          share: MODEL_PLACE.ratio,
          depth: MODEL_PLACE.metres,
          repose: MODEL_PLACE.degrees,
          density: MODEL_PLACE.density,
          mass: MODEL_PLACE.kilograms,
        },
        stream: {
          type: MODEL_PLACE.fixed,
          part: MODEL_PLACE.part,
          speed: { number: "m/s" },
          falls: MODEL_PLACE.metres,
        },
      },
    },
  },
};
