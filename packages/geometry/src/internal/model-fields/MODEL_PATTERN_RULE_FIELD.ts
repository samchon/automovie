import type { IAutoMovieModelShapePattern } from "@automovie/interface";

import { MODEL_LIMB_FIELD } from "./MODEL_LIMB_FIELD";
import { MODEL_OUTLINE_POINT_FIELD } from "./MODEL_OUTLINE_POINT_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_PULL_FIELD } from "./MODEL_PULL_FIELD";
import { MODEL_SCATTER_PLACE_FIELD } from "./MODEL_SCATTER_PLACE_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** Where the copies of a pattern stand. */
export const MODEL_PATTERN_RULE_FIELD: ModelField.IUnion<IAutoMovieModelShapePattern["rule"]> = {
  types: {
    lattice: {
      type: MODEL_PLACE.fixed,
      step: modelAxesField("m"),
      row: modelAxesField("m"),
      shifts: { list: MODEL_PLACE.ratio },
      turn: modelAxesField("degrees"),
      fill: {
        fields: {
          columns: MODEL_PLACE.ratio,
          rows: MODEL_PLACE.ratio,
          outline: { list: MODEL_OUTLINE_POINT_FIELD },
          holes: { list: { list: MODEL_OUTLINE_POINT_FIELD } },
          edge: MODEL_PLACE.fixed,
        },
      },
      loose: { list: MODEL_OUTLINE_POINT_FIELD },
    },
    scatter: {
      type: MODEL_PLACE.fixed,
      seed: MODEL_PLACE.ratio,
      place: MODEL_SCATTER_PLACE_FIELD,
      vary: {
        fields: {
          size: MODEL_PLACE.ratio,
          pitch: MODEL_PLACE.degrees,
          turn: MODEL_PLACE.degrees,
          tone: MODEL_PLACE.ratio,
        },
      },
    },
    growth: {
      type: MODEL_PLACE.fixed,
      seed: MODEL_PLACE.ratio,
      habit: MODEL_PLACE.fixed,
      levels: {
        // Only the first radius is a length. Those after it are shares.
        list: { fields: { ...MODEL_LIMB_FIELD.fields, length: MODEL_PLACE.metres } },
        fields: {
          limb: {
            fields: { ...MODEL_LIMB_FIELD.fields, length: MODEL_PLACE.metres, radius: MODEL_PLACE.metres },
          },
          length: MODEL_PLACE.ratio,
          radius: MODEL_PLACE.ratio,
          end: MODEL_PLACE.metres,
        },
      },
      pull: MODEL_PULL_FIELD,
    },
  },
};
