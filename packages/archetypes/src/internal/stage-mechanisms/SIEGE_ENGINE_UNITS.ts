import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";

/** Each dimension's unit. */
export const SIEGE_ENGINE_UNITS: Readonly<
  Record<AutoMovieArchetypeSiegeEngine.Dimension, AutoMovieModelUnit>
> = {
  armLength: "m",
  shortArm: "m",
  armMass: "kg",
  counterweight: "kg",
  projectile: "kg",
  axleHeight: "m",
  frameWidth: "m",
  cocked: "degrees",
  reach: "degrees",
  release: "degrees",
  winchRadius: "m",
  winchRatio: "",
  mass: "kg",
};
