import type { IAutoMovieModelBend } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** A length of a bar that bends. */
export const MODEL_BEND_FIELD: ModelField.IRecord<IAutoMovieModelBend> = {
  fields: {
    id: MODEL_PLACE.word,
    part: MODEL_PLACE.part,
    length: MODEL_PLACE.metres,
    about: modelAxesField(null),
    shortest: MODEL_PLACE.ratio,
    longest: MODEL_PLACE.metres,
    halvings: MODEL_PLACE.ratio,
  },
};
