import type { IAutoMovieModelDrawingFinish } from "@automovie/interface";

import { MODEL_ARC_FIELD } from "./MODEL_ARC_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const { degrees, fixed, own, ratio } = MODEL_PLACE;

/** The unit of a finish decides what its second number counts. A flare is a plain number beside two of them. */
const measure = { number: "", list: own, head: ratio } as const;
const measures = { list: measure } as const;
const axes = { fields: { x: measure, y: measure, z: measure } } as const;

const section: ModelField.IUnion<IAutoMovieModelDrawingFinish.ISection> = {
  types: {
    ellipse: { type: fixed, half: measures, centre: measures, power: ratio },
    rectangle: { type: fixed, half: measures, centre: measures, round: own },
    polygon: { type: fixed, points: { list: measures } },
    ribs: { type: fixed, count: ratio, pitch: { list: measures } },
  },
};

const form: ModelField.IUnion<IAutoMovieModelDrawingFinish.IForm> = {
  types: {
    turned: { type: fixed, unit: fixed, axis: fixed, meridian: { list: measures }, wall: fixed, arc: MODEL_ARC_FIELD },
    drawn: {
      type: fixed, unit: fixed, axis: fixed,
      stations: { list: { fields: { at: measure, section, scale: { number: "", list: ratio } } } },
      smooth: fixed, hollows: { list: { fields: { section, from: measure, to: measure } } }, bored: fixed,
    },
    block: { type: fixed, unit: fixed, edge: own, cut: fixed, corner: own, axis: fixed },
    coil: { type: fixed, unit: fixed, axis: fixed, turns: ratio, wire: own },
    edge: { type: fixed, unit: fixed, stations: { list: { list: measure } }, round: own },
    get finish(): ModelField.Fields<IAutoMovieModelDrawingFinish> {
      return MODEL_FINISH_FIELD;
    },
  },
};

export const MODEL_FINISH_FIELD: ModelField.Fields<IAutoMovieModelDrawingFinish> = {
  type: fixed,
  unit: fixed,
  bodies: { list: { fields: {
    form, size: axes, at: axes, turn: modelAxesField("degrees"),
    repeat: { types: {
      round: { type: fixed, axis: fixed, count: ratio, from: degrees },
      row: { type: fixed, count: ratio, step: axes },
    } },
  } } },
};
