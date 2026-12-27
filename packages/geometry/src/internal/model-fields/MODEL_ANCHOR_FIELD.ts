import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { MODEL_ALIGN_FIELD } from "./MODEL_ALIGN_FIELD";
import { MODEL_COURSE_LINE_FIELD } from "./MODEL_COURSE_LINE_FIELD";
import { MODEL_PART_PATH_FIELD } from "./MODEL_PART_PATH_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const anchor = (): ModelField.IRecord<IAutoMovieModelAnchor> => MODEL_ANCHOR_FIELD;

const STOP: ModelField.Fields<IAutoMovieModelAnchor.IPlane | IAutoMovieModelAnchor.IDistance> = {
  plane: anchor,
  behind: MODEL_PLACE.fixed,
  distance: MODEL_PLACE.metres,
  from: anchor,
};

/** A frame on a part, a contact or the model. */
export const MODEL_ANCHOR_FIELD: ModelField.IRecord<IAutoMovieModelAnchor> = {
  fields: {
    part: { text: "part", fields: MODEL_PART_PATH_FIELD.fields },
    copy: MODEL_PLACE.fixed,
    align: MODEL_ALIGN_FIELD,
    station: {
      fields: {
        edge: MODEL_PLACE.ratio,
        at: MODEL_PLACE.ratio,
        angle: MODEL_PLACE.degrees,
        section: MODEL_PLACE.ratio,
        axes: { list: modelAxesField(null) },
        arc: MODEL_PLACE.ratio,
        distance: MODEL_PLACE.metres,
      },
    },
    limb: {
      fields: {
        hole: MODEL_PLACE.ratio,
        side: MODEL_PLACE.fixed,
        face: MODEL_PLACE.fixed,
      },
    },
    contact: MODEL_PLACE.contact,
    touch: { fields: { about: anchor, most: MODEL_PLACE.degrees } },
    cast: {
      fields: {
        from: anchor,
        toward: { fields: { ...modelAxesField(null).fields, to: anchor } },
        stop: { fields: STOP, list: { fields: STOP } },
      },
    },
    nearest: anchor,
    farthest: modelAxesField(null),
    spread: {
      fields: {
        index: { number: "", text: "copy" },
        count: MODEL_PLACE.ratio,
        course: MODEL_COURSE_LINE_FIELD,
        spacing: MODEL_PLACE.metres,
        to: anchor,
        space: { fields: { octave: MODEL_PLACE.ratio } },
        radius: MODEL_PLACE.metres,
      },
    },
    offset: modelAxesField("m"),
    moves: {
      list: {
        fields: {
          by: MODEL_PLACE.word,
          slide: modelAxesField(null),
          turn: modelAxesField(null),
        },
      },
    },
    turn: modelAxesField("degrees"),
    facing: {
      fields: {
        out: modelAxesField(null),
        along: { fields: { ...modelAxesField(null).fields, to: anchor } },
      },
    },
    until: {
      fields: {
        about: modelAxesField(null),
        point: modelAxesField("m"),
        plane: anchor,
        shortest: MODEL_PLACE.fixed,
        within: {
          fields: { min: MODEL_PLACE.degrees, max: MODEL_PLACE.degrees },
        },
      },
    },
    reach: modelAxesField("m"),
    axes: MODEL_PLACE.fixed,
  },
};
