import type {
  IAutoMovieAngleRange,
  IAutoMovieModelJoint,
  IAutoMovieModelJointLimit,
  IAutoMovieModelJointTravel,
  IAutoMovieRigFactor,
  IAutoMovieRigStrength,
} from "@automovie/interface";

import { MODEL_AFFORDANCE_FIELD } from "./MODEL_AFFORDANCE_FIELD";
import { MODEL_ANCHOR_FIELD } from "./MODEL_ANCHOR_FIELD";
import { MODEL_COUPLING_FIELD } from "./MODEL_COUPLING_FIELD";
import { MODEL_PLACE } from "./MODEL_PLACE";
import type { ModelField } from "./ModelField";
import { modelAxesField } from "./modelAxesField";

const TRAVEL: ModelField.ISlots<
  number | IAutoMovieModelJointTravel.IEnd | IAutoMovieModelJointTravel.IArc
> = {
  number: null,
  fields: {
    point: MODEL_ANCHOR_FIELD,
    plane: MODEL_ANCHOR_FIELD,
    arc: MODEL_PLACE.metres,
    radius: MODEL_PLACE.metres,
  },
};

const RANGE: ModelField.IRecord<IAutoMovieAngleRange> = {
  fields: { min: MODEL_PLACE.degrees, max: MODEL_PLACE.degrees },
};

const DIRECTION: ModelField.ISlots<IAutoMovieModelJointLimit.IDirection> = {
  number: "degrees",
  fields: { ahead: MODEL_PLACE.metres, down: MODEL_PLACE.metres },
};

const FACTORS: ModelField<readonly IAutoMovieRigFactor[]> = {
  list: { fields: { at: MODEL_PLACE.own, factor: MODEL_PLACE.ratio } },
};

const EFFORT: ModelField.IRecord<IAutoMovieRigStrength.IDirection> = {
  fields: {
    most: MODEL_PLACE.own,
    byValue: FACTORS,
    bySpeed: FACTORS,
    braking: MODEL_PLACE.own,
  },
};

/** A joint, whose travel is in the unit of its kind. */
export const MODEL_JOINT_FIELD: ModelField.IRecord<IAutoMovieModelJoint> = {
  fields: {
    ...MODEL_AFFORDANCE_FIELD.fields,
    kind: MODEL_PLACE.fixed,
    at: MODEL_ANCHOR_FIELD,
    aperture: MODEL_PLACE.metres,
    depth: MODEL_PLACE.metres,
    length: MODEL_PLACE.metres,
    width: MODEL_PLACE.metres,
    height: MODEL_PLACE.metres,
    radius: MODEL_PLACE.metres,
    rollingRadius: MODEL_PLACE.metres,
    strength: { fields: { raising: EFFORT, lowering: EFFORT } },
    outline: { list: modelAxesField("m") },
    travel: TRAVEL,
    reverse: TRAVEL,
    follows: MODEL_COUPLING_FIELD,
    carries: MODEL_PLACE.parts,
    rides: MODEL_PLACE.contact,
    beam: {
      fields: {
        stiffness: MODEL_PLACE.pascals,
        density: MODEL_PLACE.density,
        leaves: { number: "m2" },
        damping: MODEL_PLACE.ratio,
      },
    },
    lateral: modelAxesField(null),
    flexion: {
      fields: {
        ...RANGE.fields,
        type: MODEL_PLACE.fixed,
        side: MODEL_PLACE.fixed,
        flexion: MODEL_PLACE.degrees,
        extension: MODEL_PLACE.degrees,
        range: RANGE,
        bone: DIRECTION,
        parent: DIRECTION,
      },
    },
    abduction: RANGE,
    twist: RANGE,
  },
};
