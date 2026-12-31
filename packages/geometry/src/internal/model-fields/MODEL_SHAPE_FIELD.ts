import type {
  IAutoMovieCylinderShape,
  IAutoMovieModelEdge,
  IAutoMovieModelShape,
  IAutoMovieModelShapeLoft,
} from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_ARC_FIELD } from "./MODEL_ARC_FIELD";
import { MODEL_BOW_FIELD } from "./MODEL_BOW_FIELD";
import { MODEL_CLEAR_FIELD } from "./MODEL_CLEAR_FIELD";
import { MODEL_ELLIPTIC_ARC_FIELD } from "./MODEL_ELLIPTIC_ARC_FIELD";
import { MODEL_KEYED_CHAIN_FIELD } from "./MODEL_KEYED_CHAIN_FIELD";
import { MODEL_LENGTH_FIELD } from "./MODEL_LENGTH_FIELD";
import { MODEL_LOFT_ORDER_FIELD } from "./MODEL_LOFT_ORDER_FIELD";
import { MODEL_OUTLINE_POINT_FIELD } from "./MODEL_OUTLINE_POINT_FIELD";
import { MODEL_OVAL_SECTION_FIELD } from "./MODEL_OVAL_SECTION_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_POINT_FIELD } from "./MODEL_POINT_FIELD";
import { MODEL_ROUND_SECTION_FIELD } from "./MODEL_ROUND_SECTION_FIELD";
import { MODEL_SKIN_FIELD } from "./MODEL_SKIN_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";
import { modelPatternRuleField } from "./modelPatternRuleField";
import { modelPlaneField } from "./modelPlaneField";

/** A cylinder, a capsule and a cone are declared alike. */
const ROUND: ModelField.Fields<IAutoMovieCylinderShape> = {
  type: MODEL_PLACE.fixed,
  radius: MODEL_PLACE.metres,
  height: MODEL_PLACE.metres,
  deviation: MODEL_PLACE.metres,
};

const EDGE: ModelField.IRecord<IAutoMovieModelEdge> = {
  fields: { radius: MODEL_PLACE.metres, segments: MODEL_PLACE.ratio },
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

// The element and the boundary of a growth rule both refer to this same table.
const shape = (): ModelField.IUnion<IAutoMovieModelShape> => MODEL_SHAPE_FIELD;

/** The shape of a part. */
export const MODEL_SHAPE_FIELD: ModelField.IUnion<IAutoMovieModelShape> = {
  types: {
    mesh: { type: MODEL_PLACE.fixed, mesh: { record: "whole" } },
    box: {
      type: MODEL_PLACE.fixed,
      width: MODEL_PLACE.metres,
      height: MODEL_PLACE.metres,
      depth: MODEL_PLACE.metres,
      edge: EDGE,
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
      surfaceEnds: { fields: { from: MODEL_PLACE.part, to: MODEL_PLACE.part } },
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
      wall: {
        fields: {
          from: {
            fields: {
              outer: MODEL_PLACE.metres,
              inner: MODEL_PLACE.metres,
            },
          },
          to: {
            fields: {
              outer: MODEL_PLACE.metres,
              inner: MODEL_PLACE.metres,
            },
          },
          overlap: {
            fields: {
              normal: modelAxesField(null),
              depth: MODEL_PLACE.metres,
            },
          },
        },
      },
      from: MODEL_ANCHOR_FIELD,
      to: MODEL_ANCHOR_FIELD,
      length: { fields: { radii: MODEL_PLACE.ratio } },
      vanish: MODEL_PLACE.fixed,
      round: MODEL_PLACE.fixed,
      rim: MODEL_PLACE.fixed,
      clear: MODEL_CLEAR_FIELD,
    },
    plate: {
      type: MODEL_PLACE.fixed,
      width: MODEL_PLACE.metres,
      thickness: MODEL_PLACE.metres,
      sagitta: MODEL_PLACE.metres,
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
      surfaceEnds: { fields: { from: MODEL_PLACE.part, to: MODEL_PLACE.part } },
      bendRadius: MODEL_PLACE.metres,
      helix: {
        fields: {
          start: MODEL_PLACE.degrees,
          turns: MODEL_PLACE.ratio,
          radius: MODEL_PLACE.metres,
          rise: MODEL_PLACE.metres,
          segmentsPerTurn: MODEL_PLACE.ratio,
          taper: MODEL_PLACE.ratio,
        },
      },
      fixedEnds: {
        fields: {
          pull: modelAxesField(null),
          offset: MODEL_PLACE.metres,
          travel: MODEL_PLACE.metres,
          segments: MODEL_PLACE.ratio,
        },
      },
      points: {
        list: {
          fields: {
            ...MODEL_ELLIPTIC_ARC_FIELD.fields,
            ...MODEL_BOW_FIELD.fields,
            ...MODEL_POINT_FIELD.fields,
          },
        },
      },
      radius: MODEL_PLACE.metres,
      inner: MODEL_PLACE.metres,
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
      holeGrid: {
        fields: {
          rings: MODEL_PLACE.ratio,
          pitch: MODEL_PLACE.metres,
          radius: MODEL_PLACE.metres,
          segments: MODEL_PLACE.ratio,
          center: modelPlaneField(),
        },
      },
      rectangularHoles: { list: { fields: {
        x: MODEL_PLACE.metres, y: MODEL_PLACE.metres,
        width: MODEL_PLACE.metres, height: MODEL_PLACE.metres,
      } } },
      keyedOuter: MODEL_KEYED_CHAIN_FIELD,
      keyedHoles: { list: MODEL_KEYED_CHAIN_FIELD },
      paintZones: {
        list: {
          fields: {
            id: MODEL_PLACE.word,
            segment: MODEL_PLACE.word,
            material: MODEL_PLACE.word,
            color: MODEL_PLACE.word,
          },
        },
      },
      wall: {
        fields: { thickness: MODEL_PLACE.metres, open: MODEL_PLACE.fixed },
      },
      depth: MODEL_PLACE.metres,
      edge: EDGE,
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
      floorThickness: MODEL_PLACE.metres,
      order: MODEL_LOFT_ORDER_FIELD,
      outer: { list: LOFT_SECTION },
      curves: {
        list: {
          fields: {
            after: MODEL_PLACE.ratio,
            axis: MODEL_PLACE.fixed,
            quarter: MODEL_PLACE.fixed,
            segments: MODEL_PLACE.ratio,
          },
        },
      },
      inner: { list: LOFT_SECTION },
      holes: { list: { list: LOFT_SECTION } },
      closed: MODEL_PLACE.fixed,
    },
    ring: {
      type: MODEL_PLACE.fixed,
      profile: {
        list: { fields: { ...modelPlaneField().fields, ...MODEL_ELLIPTIC_ARC_FIELD.fields } },
      },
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
            ellipse: {
              fields: {
                degrees: MODEL_PLACE.degrees,
                widest: MODEL_PLACE.fixed,
                intervals: MODEL_PLACE.ratio,
              },
            },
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
    revolution: {
      type: MODEL_PLACE.fixed,
      profile: { list: modelPlaneField() },
      segments: MODEL_PLACE.ratio,
    },
    blade: {
      type: MODEL_PLACE.fixed,
      length: MODEL_PLACE.metres,
      widths: {
        list: { fields: { at: MODEL_PLACE.ratio, width: MODEL_PLACE.metres } },
      },
      bend: MODEL_PLACE.degrees,
      cup: { number: "1/m" },
      fuller: { fields: { width: MODEL_PLACE.ratio, depth: MODEL_PLACE.metres } },
      twist: MODEL_PLACE.degrees,
      crossed: MODEL_PLACE.fixed,
      rows: MODEL_PLACE.ratio,
    },
    sheet: {
      type: MODEL_PLACE.fixed,
      outline: { list: MODEL_OUTLINE_POINT_FIELD },
      holes: { list: { list: MODEL_OUTLINE_POINT_FIELD } },
    },
    pattern: {
      type: MODEL_PLACE.fixed,
      element: shape,
      rule: modelPatternRuleField(shape),
    },
    skin: MODEL_SKIN_FIELD.fields,
    assembly: { type: MODEL_PLACE.fixed, model: { record: "whole" } },
  },
};
