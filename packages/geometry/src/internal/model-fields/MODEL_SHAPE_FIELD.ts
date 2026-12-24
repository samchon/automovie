import type {
  IAutoMovieCylinderShape,
  IAutoMovieModelShape,
  IAutoMovieModelShapeLoft,
} from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_ARC_FIELD } from "./MODEL_ARC_FIELD";
import { MODEL_CLEAR_FIELD } from "./MODEL_CLEAR_FIELD";
import { MODEL_ELLIPTIC_ARC_FIELD } from "./MODEL_ELLIPTIC_ARC_FIELD";
import { MODEL_FOLIAGE_FIELD } from "./MODEL_FOLIAGE_FIELD";
import { MODEL_GROWTH_FIELD } from "./MODEL_GROWTH_FIELD";
import { MODEL_LENGTH_FIELD } from "./MODEL_LENGTH_FIELD";
import { MODEL_OUTLINE_POINT_FIELD } from "./MODEL_OUTLINE_POINT_FIELD";
import { MODEL_OVAL_SECTION_FIELD } from "./MODEL_OVAL_SECTION_FIELD";
import { MODEL_PATTERN_RULE_FIELD } from "./MODEL_PATTERN_RULE_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_POINT_FIELD } from "./MODEL_POINT_FIELD";
import { MODEL_ROUND_SECTION_FIELD } from "./MODEL_ROUND_SECTION_FIELD";
import { MODEL_SKIN_FIELD } from "./MODEL_SKIN_FIELD";
import { MODEL_SWEEP_FIELD } from "./MODEL_SWEEP_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";
import { modelPlaneField } from "./modelPlaneField";

/** A cylinder, a capsule and a cone are declared alike. */
const ROUND: ModelField.Fields<IAutoMovieCylinderShape> = {
  type: MODEL_PLACE.fixed,
  radius: MODEL_PLACE.metres,
  height: MODEL_PLACE.metres,
  deviation: MODEL_PLACE.metres,
};

/** A path through points. */
const SPATIAL_PATH = {
  points: { list: modelAxesField("m") },
  join: MODEL_PLACE.fixed,
  closed: MODEL_PLACE.fixed,
  up: modelAxesField(null),
  tilt: { list: MODEL_PLACE.degrees },
  deviation: MODEL_PLACE.metres,
} as const;

const LOFT_SECTION: ModelField.ISlots<IAutoMovieModelShapeLoft.Section> = {
  list: MODEL_POINT_FIELD,
  fields: MODEL_ROUND_SECTION_FIELD.fields,
};

/** The shape of a part. */
export const MODEL_SHAPE_FIELD: ModelField.IUnion<IAutoMovieModelShape> = {
  types: {
    mesh: { type: MODEL_PLACE.fixed, mesh: { record: "whole" } },
    box: {
      type: MODEL_PLACE.fixed,
      width: MODEL_PLACE.metres,
      height: MODEL_PLACE.metres,
      depth: MODEL_PLACE.metres,
    },
    sphere: {
      type: MODEL_PLACE.fixed,
      radius: MODEL_PLACE.metres,
      deviation: MODEL_PLACE.metres,
    },
    capsule: ROUND,
    cylinder: ROUND,
    cone: ROUND,
    strut: {
      type: MODEL_PLACE.fixed,
      radius: {
        number: "m",
        fields: {
          mass: MODEL_PLACE.kilograms,
          after: MODEL_PLACE.parts,
          density: MODEL_PLACE.density,
          minimum: MODEL_PLACE.metres,
        },
      },
      section: {
        fields: {
          width: MODEL_PLACE.metres,
          depth: MODEL_PLACE.metres,
          across: modelAxesField(null),
        },
      },
      from: MODEL_ANCHOR_FIELD,
      to: MODEL_ANCHOR_FIELD,
      length: { fields: { radii: MODEL_PLACE.ratio } },
      vanish: MODEL_PLACE.fixed,
      round: MODEL_PLACE.fixed,
      rim: MODEL_PLACE.fixed,
      scale: { fields: { chain: MODEL_PLACE.parts, floor: MODEL_PLACE.fixed } },
      clear: MODEL_CLEAR_FIELD,
    },
    plate: {
      type: MODEL_PLACE.fixed,
      width: MODEL_PLACE.metres,
      thickness: MODEL_PLACE.metres,
      from: MODEL_ANCHOR_FIELD,
      to: MODEL_ANCHOR_FIELD,
      across: modelAxesField(null),
      lies: MODEL_PLACE.fixed,
    },
    oval: {
      type: MODEL_PLACE.fixed,
      ...MODEL_OVAL_SECTION_FIELD.fields,
      from: MODEL_ANCHOR_FIELD,
      to: MODEL_ANCHOR_FIELD,
      start: MODEL_LENGTH_FIELD,
      end: MODEL_LENGTH_FIELD,
      sides: MODEL_PLACE.ratio,
      latitudes: MODEL_PLACE.ratio,
    },
    strap: {
      type: MODEL_PLACE.fixed,
      round: MODEL_PLACE.part,
      plane: MODEL_ANCHOR_FIELD,
      toward: modelAxesField(null),
      from: MODEL_ANCHOR_FIELD,
      to: MODEL_ANCHOR_FIELD,
      over: {
        fields: {
          parts: MODEL_PLACE.parts,
          anchors: { list: MODEL_ANCHOR_FIELD },
          closed: MODEL_PLACE.fixed,
          taut: MODEL_PLACE.fixed,
        },
      },
      radius: MODEL_PLACE.metres,
      width: MODEL_PLACE.metres,
      thickness: MODEL_PLACE.metres,
      gap: MODEL_PLACE.metres,
      segments: MODEL_PLACE.ratio,
      loose: MODEL_PLACE.fixed,
    },
    drape: {
      type: MODEL_PLACE.fixed,
      round: MODEL_PLACE.part,
      plane: MODEL_ANCHOR_FIELD,
      out: modelAxesField(null),
      toward: modelAxesField(null),
      length: MODEL_PLACE.metres,
      width: MODEL_PLACE.metres,
      thickness: MODEL_PLACE.metres,
      segments: MODEL_PLACE.ratio,
    },
    path: {
      type: MODEL_PLACE.fixed,
      points: {
        list: {
          fields: {
            ...MODEL_ELLIPTIC_ARC_FIELD.fields,
            ...MODEL_POINT_FIELD.fields,
          },
        },
      },
      radius: MODEL_PLACE.metres,
      section: {
        fields: {
          width: MODEL_PLACE.metres,
          thickness: MODEL_PLACE.metres,
          across: modelAxesField(null),
        },
      },
      closed: MODEL_PLACE.fixed,
      round: MODEL_PLACE.fixed,
    },
    bar: {
      type: MODEL_PLACE.fixed,
      length: MODEL_PLACE.metres,
      bend: MODEL_PLACE.metres,
      width: MODEL_PLACE.metres,
      depth: MODEL_PLACE.metres,
      taper: MODEL_PLACE.ratio,
      segments: MODEL_PLACE.ratio,
    },
    convex: { type: MODEL_PLACE.fixed, points: { list: MODEL_POINT_FIELD } },
    dome: {
      type: MODEL_PLACE.fixed,
      radii: modelAxesField("m"),
      wall: MODEL_PLACE.metres,
      latitude: MODEL_ARC_FIELD,
      latitudes: MODEL_PLACE.ratio,
      longitudes: MODEL_PLACE.ratio,
      arc: MODEL_ARC_FIELD,
      touch: MODEL_PLACE.fixed,
    },
    ellipsoid: {
      type: MODEL_PLACE.fixed,
      radii: modelAxesField("m"),
      latitudes: MODEL_PLACE.ratio,
      longitudes: MODEL_PLACE.ratio,
      arc: MODEL_ARC_FIELD,
    },
    stone: {
      type: MODEL_PLACE.fixed,
      diameter: MODEL_PLACE.metres,
      height: MODEL_PLACE.metres,
      breadth: MODEL_PLACE.metres,
      corners: MODEL_PLACE.ratio,
      seed: MODEL_PLACE.word,
    },
    extrusion: {
      type: MODEL_PLACE.fixed,
      outer: { list: MODEL_OUTLINE_POINT_FIELD },
      holes: { list: { list: MODEL_OUTLINE_POINT_FIELD } },
      wall: {
        fields: { thickness: MODEL_PLACE.metres, open: MODEL_PLACE.fixed },
      },
      depth: MODEL_PLACE.metres,
      course: {
        fields: {
          along: {
            fields: {
              ...SPATIAL_PATH,
              pieces: {
                list: {
                  fields: {
                    length: MODEL_PLACE.metres,
                    radius: MODEL_PLACE.metres,
                    turn: MODEL_PLACE.degrees,
                  },
                },
              },
            },
          },
          segments: MODEL_PLACE.ratio,
          stations: {
            list: {
              fields: {
                at: MODEL_PLACE.ratio,
                scale: {
                  number: "",
                  fields: { x: MODEL_PLACE.ratio, y: MODEL_PLACE.ratio },
                },
              },
            },
          },
        },
      },
      weight: {
        fields: {
          mass: MODEL_PLACE.kilograms,
          after: MODEL_PLACE.parts,
          density: MODEL_PLACE.density,
        },
      },
    },
    loft: {
      type: MODEL_PLACE.fixed,
      outer: { list: LOFT_SECTION },
      inner: { list: LOFT_SECTION },
      holes: { list: { list: LOFT_SECTION } },
      closed: MODEL_PLACE.fixed,
    },
    masonry: {
      type: MODEL_PLACE.fixed,
      width: MODEL_PLACE.metres,
      height: MODEL_PLACE.metres,
      depth: MODEL_PLACE.metres,
      block: {
        fields: { width: MODEL_PLACE.metres, height: MODEL_PLACE.metres },
      },
      loose: {
        fields: {
          x: MODEL_PLACE.metres,
          bottom: MODEL_PLACE.metres,
          width: MODEL_PLACE.metres,
          height: MODEL_PLACE.metres,
        },
        together: true,
      },
    },
    ring: {
      type: MODEL_PLACE.fixed,
      profile: { list: modelPlaneField() },
      segments: MODEL_PLACE.ratio,
      arc: MODEL_ARC_FIELD,
      radii: MODEL_PLACE.fixed,
    },
    torus: {
      type: MODEL_PLACE.fixed,
      radius: MODEL_PLACE.metres,
      tube: MODEL_PLACE.metres,
      sides: MODEL_PLACE.ratio,
      segments: MODEL_PLACE.ratio,
      arc: MODEL_ARC_FIELD,
      radii: MODEL_PLACE.fixed,
      round: MODEL_PLACE.fixed,
      winds: {
        fields: {
          turns: MODEL_PLACE.ratio,
          length: MODEL_PLACE.metres,
          after: MODEL_PLACE.parts,
        },
      },
    },
    tube: {
      type: MODEL_PLACE.fixed,
      stations: {
        list: {
          fields: {
            y: MODEL_PLACE.metres,
            outer: MODEL_PLACE.metres,
            inner: MODEL_PLACE.metres,
            round: {
              fields: {
                radius: MODEL_PLACE.metres,
                segments: MODEL_PLACE.ratio,
              },
            },
          },
        },
      },
      segments: MODEL_PLACE.ratio,
      arc: MODEL_ARC_FIELD,
      radii: MODEL_PLACE.fixed,
    },
    sweep: {
      type: MODEL_PLACE.fixed,
      sweep: MODEL_SWEEP_FIELD,
      rows: { list: MODEL_PLACE.ratio },
      columns: MODEL_PLACE.ratio,
      caps: MODEL_PLACE.fixed,
      shading: MODEL_PLACE.fixed,
    },
    revolution: {
      type: MODEL_PLACE.fixed,
      profile: { list: modelPlaneField() },
      segments: MODEL_PLACE.ratio,
    },
    net: {
      type: MODEL_PLACE.fixed,
      width: MODEL_PLACE.metres,
      depth: MODEL_PLACE.metres,
      lap: MODEL_PLACE.metres,
      corners: { list: modelPlaneField() },
      pitch: MODEL_PLACE.metres,
      outline: { list: MODEL_OUTLINE_POINT_FIELD },
      columns: MODEL_PLACE.ratio,
      rows: MODEL_PLACE.ratio,
      seat: {
        fields: { length: MODEL_PLACE.metres, depth: MODEL_PLACE.metres },
      },
    },
    track: {
      type: MODEL_PLACE.fixed,
      path: { fields: SPATIAL_PATH },
      section: { list: modelPlaneField() },
      segments: MODEL_PLACE.ratio,
    },
    sheet: {
      type: MODEL_PLACE.fixed,
      outline: { list: MODEL_OUTLINE_POINT_FIELD },
      holes: { list: { list: MODEL_OUTLINE_POINT_FIELD } },
    },
    growth: MODEL_GROWTH_FIELD.fields,
    foliage: MODEL_FOLIAGE_FIELD.fields,
    pattern: {
      type: MODEL_PLACE.fixed,
      element: (): ModelField.IUnion<IAutoMovieModelShape> => MODEL_SHAPE_FIELD,
      rule: MODEL_PATTERN_RULE_FIELD,
    },
    skin: MODEL_SKIN_FIELD.fields,
    assembly: { type: MODEL_PLACE.fixed, model: { record: "whole" } },
  },
};
