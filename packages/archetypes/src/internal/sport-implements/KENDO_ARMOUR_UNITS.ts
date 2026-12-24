import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKendoArmour } from "../../models/sport/equipment/AutoMovieArchetypeKendoArmour";

/** Each kendo armour dimension's unit. */
export const KENDO_ARMOUR_UNITS: Readonly<
  Record<AutoMovieArchetypeKendoArmour.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  padThickness: "m",
  crownHeight: "m",
  grilleHeight: "m",
  grilleBulge: "m",
  barDiameter: "m",
  throatWidth: "m",
  throatSwing: "degrees",
  shoulderLength: "m",
  shoulderDepth: "m",
  shoulderSpread: "degrees",
  shoulderSwing: "degrees",
  plateHeight: "m",
  wrap: "m",
  chestArc: "degrees",
  cuffLength: "m",
  cuffDiameter: "m",
  wristBend: "degrees",
  wearReach: "m",
  strikeReach: "m",
  thumbDiameter: "m",
  thumbLength: "m",
  thumbGap: "degrees",
  thumbSpread: "degrees",
  beltHeight: "m",
  beltTurn: "degrees",
  beltBend: "degrees",
  flapWidth: "m",
  flapSwing: "degrees",
  rearFlapWidth: "m",
  rearFlapHeight: "m",
  mass: "kg",
};
