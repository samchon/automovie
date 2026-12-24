import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeArmour } from "../../models/weapons/AutoMovieArchetypeArmour";

/** Uses metres for lengths and kilograms for mass in bands and records. */
export const ARMOUR_UNITS: Readonly<
  Record<AutoMovieArchetypeArmour.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  thickness: "m",
  pad: "m",
  mass: "kg",
  headRadius: "m",
  shellRadius: "m",
  crownRadius: "m",
  rimAngle: "degrees",
  rimDrop: "m",
  chestBreadth: "m",
  chestDepth: "m",
  shoulderHeight: "m",
  waistHeight: "m",
  forearmRadius: "m",
  forearm: "m",
  hand: "m",
  upperArmRadius: "m",
  upperArm: "m",
  thighRadius: "m",
  thigh: "m",
  shankRadius: "m",
  shank: "m",
  sheetWidth: "m",
};
