import type {
  IAutoMovieModelShapeLoft,
  IAutoMovieModelShapePattern,
} from "@automovie/interface";

import { MODEL_LIMB_FIELD } from "./MODEL_LIMB_FIELD";
import { MODEL_OUTLINE_POINT_FIELD } from "./MODEL_OUTLINE_POINT_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_POINT_FIELD } from "./MODEL_POINT_FIELD";
import { MODEL_PULL_FIELD } from "./MODEL_PULL_FIELD";
import { MODEL_ROUND_SECTION_FIELD } from "./MODEL_ROUND_SECTION_FIELD";
import { MODEL_SCATTER_PLACE_FIELD } from "./MODEL_SCATTER_PLACE_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const SECTION: ModelField.ISlots<IAutoMovieModelShapeLoft.Section> = {
  list: MODEL_POINT_FIELD,
  fields: MODEL_ROUND_SECTION_FIELD.fields,
};

/** Where the copies or the lines of a pattern stand. */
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
      loose: { list: { list: MODEL_OUTLINE_POINT_FIELD } },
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
          bend: MODEL_PLACE.degrees,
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
    strings: {
      type: MODEL_PLACE.fixed,
      width: MODEL_PLACE.metres,
      depth: MODEL_PLACE.metres,
      panel: {
        fields: {
          outline: { list: MODEL_OUTLINE_POINT_FIELD },
          holes: { list: { list: MODEL_OUTLINE_POINT_FIELD } },
          sections: { list: SECTION },
          closed: MODEL_PLACE.fixed,
        },
      },
      families: {
        list: {
          fields: {
            along: { fields: { x: MODEL_PLACE.ratio, y: MODEL_PLACE.ratio } },
            pitch: MODEL_PLACE.metres,
            gaps: MODEL_PLACE.ratio,
            offset: MODEL_PLACE.metres,
            seat: {
              fields: { length: MODEL_PLACE.metres, depth: MODEL_PLACE.metres },
            },
          },
        },
      },
      weave: MODEL_PLACE.fixed,
    },
    growth: {
      type: MODEL_PLACE.fixed,
      seed: MODEL_PLACE.ratio,
      levels: {
        // The `fit` decides whether lengths and the first radius are metres.
        list: MODEL_LIMB_FIELD,
        fields: {
          limb: MODEL_LIMB_FIELD,
          length: MODEL_PLACE.ratio,
          radius: MODEL_PLACE.ratio,
          end: MODEL_PLACE.own,
        },
      },
      pull: MODEL_PULL_FIELD,
      fit: {
        fields: { height: MODEL_PLACE.metres, radius: MODEL_PLACE.metres, width: MODEL_PLACE.metres },
      },
    },
  },
};
