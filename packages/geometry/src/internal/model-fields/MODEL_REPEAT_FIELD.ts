import type { IAutoMovieModelRepeat } from "@automovie/interface";

import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_COORDINATE_FIELD } from "./MODEL_COORDINATE_FIELD";
import { MODEL_COUPLING_FIELD } from "./MODEL_COUPLING_FIELD";
import { MODEL_COURSE_LINE_FIELD } from "./MODEL_COURSE_LINE_FIELD";
import { MODEL_JOINT_FIELD } from "./MODEL_JOINT_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import { MODEL_SITE_FIELD } from "./MODEL_SITE_FIELD";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

/** Parts, joints and sites repeated along a course. */
export const MODEL_REPEAT_FIELD: ModelField.IRecord<IAutoMovieModelRepeat> = {
  fields: {
    parts: MODEL_PLACE.parts,
    cross: {
      fields: {
        along: MODEL_PLACE.fixed,
        count: MODEL_PLACE.ratio,
        spacing: MODEL_PLACE.metres,
        first: MODEL_PLACE.ratio,
      },
    },
    fill: {
      fields: {
        length: MODEL_PLACE.fixed,
        exclude: { list: { list: MODEL_PLACE.metres } },
        intervals: { fields: {
          only: { list: MODEL_PLACE.ratio },
          except: { list: MODEL_PLACE.ratio },
        } },
      },
    },
    joints: { list: MODEL_JOINT_FIELD },
    sites: { list: MODEL_SITE_FIELD },
    couplings: { list: MODEL_COUPLING_FIELD },
    colors: { entries: MODEL_PLACE.words },
    at: MODEL_ANCHOR_FIELD,
    course: {
      types: {
        circle: { type: MODEL_PLACE.fixed, clockwise: MODEL_PLACE.fixed },
        helix: {
          type: MODEL_PLACE.fixed,
          angle: MODEL_PLACE.degrees,
          rise: MODEL_PLACE.metres,
        },
        line: MODEL_COURSE_LINE_FIELD.fields,
        offset: { type: MODEL_PLACE.fixed, offset: modelAxesField("m") },
        oval: {
          type: MODEL_PLACE.fixed,
          lap: MODEL_PLACE.metres,
          radius: MODEL_PLACE.metres,
          link: MODEL_PLACE.metres,
        },
        path: {
          type: MODEL_PLACE.fixed,
          pieces: {
            list: {
              fields: {
                length: MODEL_PLACE.metres,
                radius: MODEL_PLACE.metres,
                turn: MODEL_PLACE.degrees,
              },
            },
          },
          closed: MODEL_PLACE.fixed,
          turns: MODEL_PLACE.fixed,
          sharedEnds: MODEL_PLACE.fixed,
          link: MODEL_PLACE.metres,
        },
        places: {
          type: MODEL_PLACE.fixed,
          places: { list: MODEL_ANCHOR_FIELD },
        },
        span: {
          type: MODEL_PLACE.fixed,
          to: MODEL_ANCHOR_FIELD,
          space: { fields: { octave: MODEL_PLACE.ratio } },
        },
      },
    },
    count: MODEL_PLACE.ratio,
    spacing: {
      number: "m",
      fields: { most: MODEL_PLACE.metres, least: MODEL_PLACE.metres },
    },
    pattern: { list: MODEL_PLACE.ratio },
    first: MODEL_PLACE.ratio,
    step: MODEL_PLACE.ratio,
    numbers: { list: MODEL_PLACE.ratio },
    separator: MODEL_PLACE.word,
    tail: MODEL_PLACE.word,
    contactTail: MODEL_PLACE.word,
    mass: MODEL_PLACE.kilograms,
    travels: {
      fields: {
        id: MODEL_PLACE.word,
        by: MODEL_COORDINATE_FIELD,
        step: MODEL_PLACE.own,
        closed: MODEL_PLACE.fixed,
      },
    },
  },
};
