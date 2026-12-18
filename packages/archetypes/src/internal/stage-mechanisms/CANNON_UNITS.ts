import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCannon } from "../../models/weapons/AutoMovieArchetypeCannon";

/** Each cannon dimension's unit. */
export const CANNON_UNITS: Readonly<
  Record<AutoMovieArchetypeCannon.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  trunnionHeight: "m",
  wheelDiameter: "m",
  track: "m",
  recoil: "m",
  ball: "m",
  bore: "m",
  frontWheelDiameter: "m",
  bedLength: "m",
  bedWidth: "m",
  mass: "kg",
};
