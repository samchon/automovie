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
  upright: "degrees",
  tipDrop: "m",
  post: "m",
  beam: "m",
  boxSide: "m",
  buttDiameter: "m",
  tipDiameter: "m",
  axleDiameter: "m",
  pinDiameter: "m",
  pinLength: "m",
  pinTravel: "m",
  winchHeight: "m",
  drumDiameter: "m",
  crankGrip: "m",
  pouchWidth: "m",
  pouchDepth: "m",
  pouchWall: "m",
  cordDiameter: "m",
  slingLength: "m",
  hookLength: "m",
  hookAngle: "degrees",
  release: "degrees",
  winchRadius: "m",
  winchRatio: "",
  mass: "kg",
};
