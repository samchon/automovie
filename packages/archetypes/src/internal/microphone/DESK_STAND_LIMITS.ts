import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/** Geometric limits of the desk stand's authored dimensions. */
export const DESK_STAND_LIMITS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeMicrophone.Dimension,
      IAutoMovieModelLimit<AutoMovieArchetypeMicrophone.Dimension>
    >
  >
> = {
  baseDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Diameter of the weighted base.",
  },
  baseHeight: {
    required: true,
    unit: "m",
    minimum: "rubberThickness",
    maximum: null,
    open: "minimum",
    source: "The weighted base stands above its rubber underside.",
  },
  rubberThickness: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "baseHeight",
    open: "both",
    source: "Thickness of the rubber underside beneath the base.",
  },
  neckReach: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Forward reach of the gooseneck's arc.",
  },
  neckRise: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Rise of the gooseneck's arc above the base.",
  },
  neckDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "capsuleDiameter",
    open: "both",
    source: "The gooseneck is thinner than the capsule.",
  },
  capsuleLength: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Length of the microphone capsule body.",
  },
  capsuleDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "grilleDiameter",
    open: "both",
    source: "The capsule body is narrower than its grille.",
  },
  grilleDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Diameter of the grille.",
  },
  grilleLength: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Length of the grille along the capsule axis.",
  },
  muteDiameter: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "baseDiameter",
    open: "both",
    source: "The mute button fits on the base's top.",
  },
  muteTravel: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "baseHeight",
    open: "both",
    source: "The mute button sinks into the base when pressed.",
  },
  mass: {
    required: true,
    unit: "kg",
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "Mass of the complete desk stand microphone.",
  },
};
