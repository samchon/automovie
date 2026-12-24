import type { IAutoMovieSweep } from "@automovie/interface";

import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SWEEP_SECTION_FIELD } from "./MODEL_SWEEP_SECTION_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** Sections carried along a spine. Its angles are radians. */
export const MODEL_SWEEP_FIELD: ModelField.IRecord<IAutoMovieSweep> = {
  fields: {
    correspondence: MODEL_PLACE.fixed,
    spine: {
      fields: {
        points: { list: modelAxesField("m") },
        normal: modelAxesField(null),
        tangents: {
          fields: { start: modelAxesField(null), end: modelAxesField(null) },
        },
      },
    },
    orientation: MODEL_PLACE.fixed,
    scale: {
      list: { fields: { at: MODEL_PLACE.ratio, value: MODEL_PLACE.ratio } },
    },
    stations: {
      list: {
        fields: {
          at: MODEL_PLACE.ratio,
          section: MODEL_SWEEP_SECTION_FIELD,
          holes: { list: MODEL_SWEEP_SECTION_FIELD },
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
    guides: {
      list: {
        fields: {
          angle: MODEL_PLACE.ratio,
          radii: {
            list: {
              fields: { at: MODEL_PLACE.ratio, value: MODEL_PLACE.metres },
            },
          },
        },
      },
    },
    features: {
      list: {
        fields: {
          type: MODEL_PLACE.fixed,
          width: MODEL_PLACE.metres,
          points: {
            list: {
              fields: {
                at: MODEL_PLACE.ratio,
                angle: MODEL_PLACE.ratio,
                radius: MODEL_PLACE.metres,
                offset: MODEL_PLACE.metres,
              },
            },
          },
        },
      },
    },
  },
};
