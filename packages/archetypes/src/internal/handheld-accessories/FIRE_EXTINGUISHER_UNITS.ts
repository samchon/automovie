import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFireExtinguisher } from "../../models/props/equipment/AutoMovieArchetypeFireExtinguisher";

/** Each dimension's unit. */
export const FIRE_EXTINGUISHER_UNITS: Readonly<
  Record<AutoMovieArchetypeFireExtinguisher.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  diameter: "m",
  mass: "kg",
  headHeight: "m",
  valveWidth: "m",
  valveHeight: "m",
  valveDepth: "m",
  barWidth: "m",
  handleThickness: "m",
  leverThickness: "m",
  leverGap: "m",
  cheekWidth: "m",
  cheekDepth: "m",
  webWidth: "m",
  webDepth: "m",
  pinDiameter: "m",
  pinSetback: "m",
  pinReach: "m",
  pinPull: "m",
  ringDiameter: "m",
  ringWire: "m",
  hornDiameter: "m",
  hornHeight: "m",
  tipInset: "m",
};
