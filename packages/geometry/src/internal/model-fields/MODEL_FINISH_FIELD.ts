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
    rectangle: { type: fixed, half: measures, centre: measures, round: { ...own, list: ratio } },
    polygon: { type: fixed, points: { list: measures } },
    ribs: { type: fixed, count: ratio, pitch: { list: measures } },
  },
};

const stations = {
  list: { fields: { at: measure, section, scale: { number: "", list: ratio } } },
} as const;
const toward = { fields: { x: ratio, y: ratio, z: ratio } } as const;

const form: ModelField.IUnion<IAutoMovieModelDrawingFinish.IForm> = {
  types: {
    turned: {
      type: fixed,
      unit: fixed,
      axis: fixed,
      meridian: {
        list: {
          ...measures,
          fields: {
            center: measures, radius: own, from: degrees, to: degrees, segments: ratio, flare: ratio,
          },
        },
      },
      wall: fixed,
      arc: MODEL_ARC_FIELD,
    },
    drawn: {
      type: fixed,
      unit: fixed,
      axis: fixed,
      stations,
      scale: { fields: { axis: fixed, samples: { list: { list: ratio } } } },
      smooth: fixed,
      hollows: {
        list: {
          fields: {
            section, from: measure, to: measure,
            repeat: { fields: { type: fixed, count: ratio, step: measures } },
          },
        },
      },
      bored: fixed,
    },
    swept: {
      type: fixed,
      unit: fixed,
      stations,
      spine: {
        types: {
          line: {
            type: fixed,
            points: { list: measures },
            first: fixed,
            bend: own,
            smooth: { fields: { start: toward, end: toward } },
          },
          arc: {
            type: fixed,
            axis: fixed,
            from: degrees,
            to: degrees,
            half: measures,
          },
        },
      },
    },
    block: {
      type: fixed,
      unit: fixed,
      edge: own,
      cut: fixed,
      corner: own,
      axis: fixed,
    },
    coil: { type: fixed, unit: fixed, axis: fixed, turns: ratio, wire: own },
    recessed: {
      type: fixed,
      unit: fixed,
      divisions: ratio,
      profile: { list: { list: ratio } },
      places: { list: { fields: { face: fixed, column: ratio, row: ratio } } },
    },
    edge: {
      type: fixed,
      unit: fixed,
      stations: { list: { list: measure } },
      round: own,
    },
    get finish(): ModelField.Fields<IAutoMovieModelDrawingFinish> {
      return MODEL_FINISH_FIELD;
    },
  },
};

export const MODEL_FINISH_FIELD: ModelField.Fields<IAutoMovieModelDrawingFinish> = {
  type: fixed,
  unit: fixed,
  bodies: {
    list: {
      fields: {
        form,
        enabled: ratio,
        size: axes,
        at: axes,
        turn: modelAxesField("degrees"),
        repeat: {
          types: {
            round: { type: fixed, axis: fixed, count: ratio, from: degrees },
            row: { type: fixed, count: ratio, step: axes },
          },
        },
      },
    },
  },
};
