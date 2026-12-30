import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelCouplingStroke,
  IAutoMovieModelRepeat,
  IAutoMovieRigCouplingTie,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const RANGE: ModelField.IRecord<IAutoMovieRigRange> = {
  fields: { least: MODEL_PLACE.own, most: MODEL_PLACE.own },
};

const COORDINATE: ModelField.IRecord<IAutoMovieModelRepeat.ICoordinate> = {
  fields: {
    of: { text: "joint" },
    axis: MODEL_PLACE.word,
    copy: { text: "which" },
  },
};

const TIE: ModelField.Fields<IAutoMovieRigCouplingTie<IAutoMovieModelRepeat.ICoordinate>> = {
  while: { list: { fields: { coordinate: COORDINATE, range: RANGE } } },
  at: MODEL_PLACE.fixed,
  oneWay: { fields: { toward: MODEL_PLACE.fixed, pitch: MODEL_PLACE.own } },
};

const PAIR: ModelField.Fields<IPair> = {
  type: MODEL_PLACE.fixed,
  id: MODEL_PLACE.word,
  leader: COORDINATE,
  follower: COORDINATE,
  holds: MODEL_PLACE.fixed,
};

const term = (): ModelField.ISlots<IAutoMovieModelCouplingFormula.ITerm> => TERM;

/** A formula, whose numbers are read without their units. */
const TERM: ModelField.ISlots<IAutoMovieModelCouplingFormula.ITerm> = {
  number: null,
  text: "copy",
  fields: { type: MODEL_PLACE.fixed, left: term, right: term, of: term },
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
            coordinate: COORDINATE,
            factor: MODEL_PLACE.own,
            count: MODEL_PLACE.fixed,
            table: {
              fields: {
                rows: {
                  list: {
                    fields: { at: MODEL_PLACE.own, value: MODEL_PLACE.own },
                  },
                },
                repeats: MODEL_PLACE.fixed,
              },
            },
            times: COORDINATE,
          },
        },
      },
      range: RANGE,
      holds: COORDINATE,
    },
    table: {
      ...TIE,
      ...PAIR,
      rows: {
        list: { fields: { leader: MODEL_PLACE.own, follower: MODEL_PLACE.own } },
      },
      repeats: MODEL_PLACE.fixed,
      closed: MODEL_PLACE.fixed,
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
    formula: {
      ...PAIR,
      value: {
        number: null,
        text: "copy",
        fields: {
          type: MODEL_PLACE.fixed, left: term, right: term, of: term,
          fullRadius: MODEL_PLACE.metres, coreRadius: MODEL_PLACE.metres,
          retained: MODEL_PLACE.ratio, unit: MODEL_PLACE.fixed,
        },
      },
      within: MODEL_PLACE.own,
    },
  },
};

/** What all couplings of two coordinates state. */
interface IPair extends Omit<
  IAutoMovieModelCouplingStroke,
  "follower" | "leader" | "travel"
> {
  readonly leader: IAutoMovieModelRepeat.ICoordinate;
  readonly follower: IAutoMovieModelRepeat.ICoordinate;
}
