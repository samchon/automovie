import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKitchenUtensil } from "../../models/props/household/AutoMovieArchetypeKitchenUtensil";

/** Units of the kitchen utensil measurements. */
export const KITCHEN_UTENSIL_UNITS: Readonly<
  Record<AutoMovieArchetypeKitchenUtensil.Dimension, AutoMovieModelUnit>
> = {
  handleLength: "m",
  handleDiameter: "m",
  handleWidth: "m",
  handleThickness: "m",
  headLength: "m",
  headWidth: "m",
  bladeDepth: "m",
  width: "m",
  depth: "m",
  height: "m",
  wallThickness: "m",
  holeWidth: "m",
  holeHeight: "m",
  handleRise: "m",
  barrelLength: "m",
  barrelDiameter: "m",
  neckLength: "m",
  bladeLength: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  wireDiameter: "m",
  armLength: "m",
  armWidth: "m",
  armThickness: "m",
  openWidth: "m",
  armDiameter: "m",
  slotWidth: "m",
  toothRise: "m",
  gripRoom: "m",
  rodDiameter: "m",
  neckDiameter: "m",
  tipLength: "m",
  tipThickness: "m",
  bendPlace: "m",
  slotLength: "m",
  toothWidth: "m",
  bladeRoot: "m",
  shoulderLength: "m",
  rootWidth: "m",
  mass: "kg",
};
