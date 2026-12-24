import type { AutoMovieArchetypeStageWeaponProp } from "../../models/props/equipment/AutoMovieArchetypeStageWeaponProp";

/** The unit of each size of a padded long prop. */
export const STAGE_SHAFT_UNITS: Readonly<
  Record<AutoMovieArchetypeStageWeaponProp.Dimension, "m" | "kg">
> = {
  mass: "kg",
  height: "m",
  shaftDiameter: "m",
  shaftLength: "m",
  headLength: "m",
  headWidth: "m",
  headDepth: "m",
  headOffset: "m",
  gripHeight: "m",
  gripLength: "m",
  gripLower: "m",
  gripUpper: "m",
  axeReach: "m",
  axeLength: "m",
  axeHeight: "m",
  hookReach: "m",
  sideReach: "m",
  sideLength: "m",
  linkDiameter: "m",
};
