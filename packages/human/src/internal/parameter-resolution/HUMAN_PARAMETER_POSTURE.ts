import type { IAutoMovieHumanPosture } from "@automovie/interface";

import type { IHumanParameterGroup } from "./IHumanParameterGroup";
import type { IHumanParameterLayout } from "./IHumanParameterLayout";
import type { IHumanParameterRange } from "./IHumanParameterRange";

const TURN: IHumanParameterRange & { readonly optional?: false } =
  { type: "range", min: -180, max: 180, unit: "degree" };

const BONE: IHumanParameterGroup & {
  readonly fields: IHumanParameterLayout<IAutoMovieHumanPosture.ITurn>;
  readonly optional: true;
} = { type: "group", optional: true, fields: { spread: TURN, flexion: TURN } };

const FINGER: IHumanParameterGroup & {
  readonly fields: IHumanParameterLayout<IAutoMovieHumanPosture.IFinger>;
  readonly optional: true;
} = {
  type: "group",
  optional: true,
  fields: { spread: TURN, flexion: TURN, pip: TURN, dip: TURN },
};

/** The posture in which the body is drawn. */
export const HUMAN_PARAMETER_POSTURE: IHumanParameterGroup & {
  readonly fields: IHumanParameterLayout<IAutoMovieHumanPosture>;
  readonly optional: true;
} = {
  type: "group",
  optional: true,
  fields: {
    base: {
      type: "choice",
      values: { a: true, t: true, anatomical: true },
      optional: true,
    },
    shoulderAbduction: {
      type: "range",
      min: 0,
      max: 180,
      unit: "degree",
      optional: true,
    },
    elbowFlexion: {
      type: "range",
      min: 0,
      max: 180,
      unit: "degree",
      optional: true,
    },
    hipAbduction: {
      type: "range",
      min: 0,
      max: 90,
      unit: "degree",
      optional: true,
    },
    fingers: {
      type: "group",
      optional: true,
      fields: { index: FINGER, middle: FINGER, ring: FINGER, little: FINGER },
    },
    thumb: {
      type: "group",
      optional: true,
      fields: { metacarpal: BONE, proximal: BONE, distal: BONE },
    },
  },
};
