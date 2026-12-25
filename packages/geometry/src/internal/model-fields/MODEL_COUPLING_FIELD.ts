import type {
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelRepeat,
  IAutoMovieRigCouplingTie,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_COORDINATE_FIELD } from "./MODEL_COORDINATE_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const RANGE: ModelField.IRecord<IAutoMovieRigRange> = {
  fields: { least: MODEL_PLACE.own, most: MODEL_PLACE.own },
};

const TIE: ModelField.Fields<IAutoMovieRigCouplingTie> = {
  while: { list: { fields: { coordinate: MODEL_COORDINATE_FIELD, range: RANGE } } },
  at: MODEL_PLACE.fixed,
  oneWay: { fields: { toward: MODEL_PLACE.fixed, pitch: MODEL_PLACE.own } },
};

const PAIR: ModelField.Fields<Omit<IAutoMovieModelCouplingStroke, "travel">> = {
  type: MODEL_PLACE.fixed,
  id: MODEL_PLACE.word,
  leader: MODEL_COORDINATE_FIELD,
  follower: MODEL_COORDINATE_FIELD,
  holds: MODEL_PLACE.fixed,
};

/** What ties the joints of a model, whose ids its coordinates name. */
export const MODEL_COUPLING_FIELD: ModelField.IUnion<IAutoMovieModelRepeat.ICoupling> = {
  types: {
    sum: {
      ...TIE,
      type: MODEL_PLACE.fixed,
      id: MODEL_PLACE.word,
      terms: {
        list: {
          fields: {
            coordinate: MODEL_COORDINATE_FIELD,
            factor: MODEL_PLACE.own,
            table: {
              fields: {
                rows: { list: { fields: { at: MODEL_PLACE.own, value: MODEL_PLACE.own } } },
                repeats: MODEL_PLACE.fixed,
              },
            },
            times: MODEL_COORDINATE_FIELD,
          },
        },
      },
      range: RANGE,
      holds: MODEL_COORDINATE_FIELD,
    },
    table: {
      ...TIE,
      ...PAIR,
      rows: { list: { fields: { leader: MODEL_PLACE.own, follower: MODEL_PLACE.own } } },
      repeats: MODEL_PLACE.fixed,
    },
    linkage: {
      ...PAIR,
      point: MODEL_ANCHOR_FIELD,
      against: MODEL_ANCHOR_FIELD,
      along: modelAxesField(null),
      within: MODEL_PLACE.metres,
    },
    line: { ...PAIR, line: MODEL_PLACE.word },
    passing: {
      ...PAIR,
      point: MODEL_ANCHOR_FIELD,
      plane: MODEL_ANCHOR_FIELD,
      over: MODEL_PLACE.metres,
    },
    pickup: {
      ...PAIR,
      point: MODEL_ANCHOR_FIELD,
      against: MODEL_ANCHOR_FIELD,
      gap: MODEL_PLACE.metres,
    },
    stroke: { ...PAIR, travel: MODEL_PLACE.own },
  },
};
