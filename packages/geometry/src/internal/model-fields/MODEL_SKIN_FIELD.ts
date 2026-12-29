import type { IAutoMovieModelShapeSkin } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_KEYED_CHAIN_FIELD } from "./MODEL_KEYED_CHAIN_FIELD";
import { MODEL_LENGTH_FIELD } from "./MODEL_LENGTH_FIELD";
import { MODEL_OVAL_SECTION_FIELD } from "./MODEL_OVAL_SECTION_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const TUBE: ModelField.Fields<IAutoMovieModelShapeSkin.ITube> = {
  sides: MODEL_PLACE.ratio,
  start: MODEL_LENGTH_FIELD,
  end: MODEL_LENGTH_FIELD,
  latitudes: MODEL_PLACE.ratio,
};

/** A skin that follows several parts. */
export const MODEL_SKIN_FIELD: ModelField.IRecord<IAutoMovieModelShapeSkin> = {
  fields: {
    type: MODEL_PLACE.fixed,
    tubes: {
      list: {
        types: {
          chain: {
            type: MODEL_PLACE.fixed,
            ...TUBE,
            bars: {
              list: {
                fields: {
                  ...MODEL_OVAL_SECTION_FIELD.fields,
                  part: MODEL_PLACE.part,
                },
              },
            },
            joints: {
              list: {
                fields: {
                  reach: MODEL_PLACE.metres,
                  steps: MODEL_PLACE.ratio,
                  ...MODEL_OVAL_SECTION_FIELD.fields,
                },
              },
            },
            before: {
              fields: {
                part: MODEL_PLACE.part,
                reach: MODEL_PLACE.metres,
                steps: MODEL_PLACE.ratio,
                within: {
                  fields: { part: MODEL_PLACE.part, depth: MODEL_PLACE.metres },
                },
              },
            },
            after: {
              fields: {
                part: MODEL_PLACE.part,
                reach: MODEL_PLACE.metres,
                steps: MODEL_PLACE.ratio,
              },
            },
          },
          sections: {
            type: MODEL_PLACE.fixed,
            ...TUBE,
            sections: {
              list: {
                fields: {
                  ...MODEL_OVAL_SECTION_FIELD.fields,
                  key: MODEL_PLACE.word,
                  chain: MODEL_KEYED_CHAIN_FIELD,
                  at: MODEL_ANCHOR_FIELD,
                  normal: modelAxesField(null),
                  influences: {
                    list: {
                      fields: {
                        part: MODEL_PLACE.part,
                        weight: MODEL_PLACE.ratio,
                      },
                    },
                  },
                },
              },
            },
          },
          cover: {
            type: MODEL_PLACE.fixed,
            parts: MODEL_PLACE.parts,
            bones: MODEL_PLACE.parts,
          },
        },
      },
    },
  },
};
