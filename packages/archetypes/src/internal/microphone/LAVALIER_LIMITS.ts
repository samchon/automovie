import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/** Geometric limits of the lavalier's authored dimensions. */
export const LAVALIER_LIMITS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeMicrophone.Dimension,
      IAutoMovieModelLimit<AutoMovieArchetypeMicrophone.Dimension>
    >
  >
> = {
  capsuleLength: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Length of the microphone capsule.",
  },
  capsuleDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "windscreenDiameter",
    open: "both",
    source: "The capsule fits inside its foam windscreen.",
  },
  windscreenDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Diameter of the foam windscreen.",
  },
  mountLength: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Distance from the clip's front jaw to the capsule's axis.",
  },
  clipWidth: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Width of the lapel clip's jaws.",
  },
  clipHeight: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Height of the lapel clip's jaws.",
  },
  clipThickness: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "clipWidth",
    open: "both",
    source: "Thickness of one clip jaw.",
  },
  jawGap: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "clipHeight",
    open: "both",
    source: "Gap between the jaws holds the lapel cloth.",
  },
  cableLength: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Length of the cable run.",
  },
  cableDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "capsuleDiameter",
    open: "both",
    source: "The cable is thinner than the capsule.",
  },
  mass: {
    required: true,
    unit: "kg",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Mass of the complete lavalier microphone.",
  },
};
