import type { IAutoMovieModelPlaceSurface } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** Where a surface lies in the frame of its contact. */
export const MODEL_LAID_FIELD: ModelField.IRecord<IAutoMovieModelPlaceSurface.ILaid> = {
  fields: {
    frame: {
      fields: {
        position: modelAxesField("m"),
        rotation: {
          fields: {
            x: MODEL_PLACE.ratio,
            y: MODEL_PLACE.ratio,
            z: MODEL_PLACE.ratio,
            w: MODEL_PLACE.ratio,
          },
        },
      },
    },
  },
};
