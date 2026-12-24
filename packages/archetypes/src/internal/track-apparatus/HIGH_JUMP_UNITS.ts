import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHighJump } from "../../models/sport/equipment/AutoMovieArchetypeHighJump";

/** Each dimension's unit of a high jump's or a pole vault's apparatus. */
export const HIGH_JUMP_UNITS: Readonly<
  Record<AutoMovieArchetypeHighJump.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  diameter: "m",
  endLength: "m",
  endWidth: "m",
  span: "m",
  above: "m",
  uprightDiameter: "m",
  uprightSpan: "m",
  supportLength: "m",
  supportWidth: "m",
  supportThickness: "m",
  armDiameter: "m",
  pegDiameter: "m",
  pegLength: "m",
  pegBacking: "m",
  baseLength: "m",
  baseWidth: "m",
  baseHeight: "m",
  setback: "m",
  plateThickness: "m",
  boxLength: "m",
  boxFloor: "m",
  boxDepth: "m",
  boxWidth: "m",
  boxEnd: "m",
  boxTop: "m",
  mass: "kg",
};
