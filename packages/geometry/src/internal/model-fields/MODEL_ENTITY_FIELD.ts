import type { IAutoMovieModelEntity } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";

/** The rig a model is moved by. The fields of `rig` are the engine's own rig
 * declaration, whose numbers take the unit of the coordinate they belong to. */
export const MODEL_ENTITY_FIELD: ModelField.IRecord<IAutoMovieModelEntity> = {
  fields: {
    profile: MODEL_PLACE.word,
    root: MODEL_PLACE.part,
    effectors: {
      list: {
        fields: {
          id: MODEL_PLACE.word,
          kind: MODEL_PLACE.fixed,
          side: MODEL_PLACE.fixed,
          at: MODEL_ANCHOR_FIELD,
          optional: MODEL_PLACE.fixed,
          chain: MODEL_PLACE.contacts,
          swingFold: {
            fields: { link: MODEL_PLACE.contact, direction: MODEL_PLACE.ratio },
          },
        },
      },
    },
    rig: { record: "plain" },
  },
};
