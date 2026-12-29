import type { IAutoMovieKeyedChain } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelPlaneField } from "./modelPlaneField";

const LAW_EXPRESSION = { number: "m", record: "plain" } as const;

/** One open or closed 2D chain of keyed segments (#8794). */
export const MODEL_KEYED_CHAIN_FIELD: ModelField.IRecord<IAutoMovieKeyedChain> = {
  fields: {
    start: modelPlaneField(),
    closed: MODEL_PLACE.fixed,
    segments: {
      list: {
        types: {
          line: {
            type: MODEL_PLACE.fixed,
            key: MODEL_PLACE.word,
            to: modelPlaneField(),
            round: MODEL_PLACE.metres,
          },
          arc: {
            type: MODEL_PLACE.fixed,
            key: MODEL_PLACE.word,
            center: modelPlaneField(),
            radii: modelPlaneField(),
            from: MODEL_PLACE.degrees,
            to: MODEL_PLACE.degrees,
            segments: MODEL_PLACE.ratio,
            round: MODEL_PLACE.metres,
          },
          law: {
            type: MODEL_PLACE.fixed,
            key: MODEL_PLACE.word,
            parameter: MODEL_PLACE.word,
            from: MODEL_PLACE.ratio,
            to: MODEL_PLACE.ratio,
            x: LAW_EXPRESSION,
            y: LAW_EXPRESSION,
            angleUnit: MODEL_PLACE.fixed,
            segments: MODEL_PLACE.ratio,
            round: MODEL_PLACE.metres,
          },
        },
      },
    },
  },
};
