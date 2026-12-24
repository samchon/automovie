import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelCouplingLine,
} from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const COUPLING: ModelField.Fields<Omit<IAutoMovieModelCouplingLine, "line">> = {
  type: MODEL_PLACE.fixed,
  id: MODEL_PLACE.contact,
  reversible: MODEL_PLACE.fixed,
};

/** How a joint follows another, whose id it names. */
export const MODEL_COUPLING_FIELD: ModelField.IUnion<IAutoMovieModelCoupling> = {
  types: {
    ratio: { ...COUPLING, ratio: MODEL_PLACE.own },
    table: {
      ...COUPLING,
      table: {
        list: { fields: { leader: MODEL_PLACE.own, follower: MODEL_PLACE.own } },
      },
    },
    sum: {
      type: MODEL_PLACE.fixed,
      terms: {
        list: {
          types: {
            ratio: { type: MODEL_PLACE.fixed, id: MODEL_PLACE.contact, times: MODEL_PLACE.contact, ratio: MODEL_PLACE.own },
            table: {
              type: MODEL_PLACE.fixed,
              id: MODEL_PLACE.contact,
              times: MODEL_PLACE.contact,
              table: {
                list: { fields: { leader: MODEL_PLACE.own, follower: MODEL_PLACE.own } },
              },
            },
          },
        },
      },
    },
    loop: {
      ...COUPLING,
      point: MODEL_ANCHOR_FIELD,
      against: MODEL_ANCHOR_FIELD,
      along: modelAxesField(null),
      within: MODEL_PLACE.metres,
    },
    line: { ...COUPLING, line: MODEL_PLACE.word },
    passing: {
      ...COUPLING,
      point: MODEL_ANCHOR_FIELD,
      plane: MODEL_ANCHOR_FIELD,
      over: MODEL_PLACE.metres,
    },
    pickup: {
      type: MODEL_PLACE.fixed,
      id: MODEL_PLACE.contact,
      point: MODEL_ANCHOR_FIELD,
      against: MODEL_ANCHOR_FIELD,
      gap: MODEL_PLACE.metres,
    },
    stroke: { ...COUPLING, travel: MODEL_PLACE.own },
  },
};
