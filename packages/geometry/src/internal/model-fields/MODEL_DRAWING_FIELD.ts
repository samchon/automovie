import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionOutline,
  IAutoMovieModelDrawing,
  IAutoMovieSweepSection,
} from "@automovie/interface";

import { MODEL_ARC_FIELD } from "./MODEL_ARC_FIELD";
import { MODEL_BOW_FIELD } from "./MODEL_BOW_FIELD";
import { MODEL_ELLIPTIC_ARC_FIELD } from "./MODEL_ELLIPTIC_ARC_FIELD";
import { MODEL_FINISH_FIELD } from "./MODEL_FINISH_FIELD";
import { MODEL_LOFT_ORDER_FIELD } from "./MODEL_LOFT_ORDER_FIELD";
import { MODEL_PART_PATH_FIELD } from "./MODEL_PART_PATH_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";
import { modelPlaneField } from "./modelPlaneField";

const { metres, ratio, word, fixed } = MODEL_PLACE;
const point = modelAxesField("m");
const direction = modelAxesField(null);
const plane = modelPlaneField();

const length: ModelField.IRecord<IAutoMovieConstructionOutline> = {
  fields: {
    knots: {
      list: {
        fields: {
          site: word,
          station: metres,
          value: metres,
          jet: { fields: { first: metres, second: metres } },
        },
      },
    },
    parameter: {
      fields: {
        type: fixed,
        bottom: metres,
        top: metres,
        pole: metres,
        end: fixed,
      },
    },
    range: { fields: { minimum: metres, maximum: metres } },
  },
};
const axis: ModelField.IUnion<IAutoMovieConstructionAxis> = {
  types: {
    level: { type: fixed, origin: { fields: { x: length, z: length } } },
    parallel: {
      type: fixed,
      origin: { fields: { x: length, y: length, z: length } },
      u: direction,
      v: direction,
    },
    straight: { type: fixed, origin: point, u: direction, v: direction },
    curved: {
      type: fixed,
      knots: { list: { fields: { station: metres, point } } },
      u: direction,
      step: metres,
    },
    jointed: {
      type: fixed,
      centres: { list: point },
      halves: { list: metres },
      up: direction,
      roll: { fields: { from: metres, to: metres, up: direction } },
    },
  },
};
const section: ModelField.IRecord<IAutoMovieSweepSection> = {
  fields: {
    type: fixed,
    points: {
      list: {
        fields: {
          ...plane.fields,
          ...MODEL_ELLIPTIC_ARC_FIELD.fields,
          ...MODEL_BOW_FIELD.fields,
        },
      },
    },
    right: metres,
    left: metres,
    up: metres,
    down: metres,
    centre: plane,
    exponents: {
      fields: {
        upperRight: ratio,
        upperLeft: ratio,
        lowerRight: ratio,
        lowerLeft: ratio,
      },
    },
    parameterization: fixed,
    segments: {
      list: {
        fields: {
          kind: fixed,
          p0: plane,
          p1: plane,
          p2: plane,
          p3: plane,
          weight: ratio,
          startSharpness: ratio,
        },
      },
    },
  },
};

const FORM: ModelField.IUnion<IAutoMovieModelDrawing.IForm> = {
  types: {
    loft: {
      type: fixed,
      name: word,
      axis,
      loops: {
        list: {
          fields: {
            name: word,
            hole: fixed,
            order: MODEL_LOFT_ORDER_FIELD,
            sections: {
              list: {
                fields: {
                  station: metres,
                  outline: {
                    list: {
                      fields: {
                        point: { list: metres },
                        corner: fixed,
                        mark: word,
                        ...MODEL_ELLIPTIC_ARC_FIELD.fields,
                        start: { fields: { corner: fixed, mark: word } },
                        end: { fields: { corner: fixed, mark: word } },
                      },
                    },
                  },
                  curve: {
                    fields: {
                      segments: ratio,
                      bow: { list: metres },
                      quarter: fixed,
                    },
                  },
                },
              },
            },
            guides: {
              list: {
                fields: {
                  mark: word,
                  points: {
                    list: {
                      fields: { station: metres, point: { list: metres } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    sweep: {
      type: fixed,
      sweep: {
        fields: {
          correspondence: fixed,
          orientation: fixed,
          walls: fixed,
          spine: {
            fields: {
              corners: fixed,
              points: { list: { fields: { ...point.fields, ...MODEL_ELLIPTIC_ARC_FIELD.fields } } },
              normal: direction,
              tangents: { fields: { start: direction, end: direction } },
            },
          },
          stations: {
            list: {
              fields: {
                at: ratio,
                section,
                holes: { list: section },
                rotation: { fields: { x: ratio, y: ratio, z: ratio, w: ratio, axes: { list: direction } } },
              },
            },
          },
          scale: { list: { fields: { at: ratio, value: ratio } } },
        },
      },
    },
    revolve: {
      type: fixed,
      closed: fixed,
      profile: {
        list: {
          fields: {
            ...plane.fields,
            ...MODEL_ELLIPTIC_ARC_FIELD.fields,
            samples: { list: { list: ratio } },
            span: { list: ratio },
            length: metres,
            radii: { fields: { ...plane.fields, perimeter: metres }, list: metres },
          },
        },
      },
      arc: MODEL_ARC_FIELD,
    },
    truncate: { type: fixed, share: ratio },
    padded: {
      type: fixed,
      width: metres,
      height: metres,
      depth: metres,
      along: fixed,
      round: metres,
      corner: metres,
      crown: metres,
    },
    tube: {
      type: fixed,
      start: point,
      runs: { list: { fields: { toward: direction, length: metres } } },
      radius: metres,
      setback: metres,
    },
    bevel: {
      type: fixed,
      width: metres,
      height: metres,
      depth: metres,
      inset: metres,
    },
    mesh: { type: fixed, mesh: { record: "whole" } },
    group: {
      type: fixed,
      bodies: {
        list: {
          fields: {
            form: (): ModelField.IUnion<IAutoMovieModelDrawing.IForm> => FORM,
            offset: point,
            turn: modelAxesField("degrees"),
            reach: point,
          },
        },
      },
    },
  },
};

/** Only the first name of a part path follows a repeat. Sketch labels stay local. */
export const MODEL_DRAWING_FIELD: ModelField.IRecord<IAutoMovieModelDrawing> = {
  fields: {
    part: { text: "part", fields: MODEL_PART_PATH_FIELD.fields },
    copy: fixed,
    form: { types: { ...FORM.types, finish: MODEL_FINISH_FIELD } },
  },
};
