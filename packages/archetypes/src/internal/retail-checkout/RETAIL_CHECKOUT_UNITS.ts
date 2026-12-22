import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRetailCheckout } from "../../models/furniture/AutoMovieArchetypeRetailCheckout";

/** Units of the retail checkout measurements. */
export const RETAIL_CHECKOUT_UNITS: Readonly<
  Record<AutoMovieArchetypeRetailCheckout.Dimension, AutoMovieModelUnit>
> = {
  headWidth: "m",
  headBackWidth: "m",
  headHeight: "m",
  headDepth: "m",
  headChamfer: "m",
  handleLength: "m",
  handleWidth: "m",
  handleDepth: "m",
  handleLean: "m",
  footHeight: "m",
  footDiameter: "m",
  triggerWidth: "m",
  triggerHeight: "m",
  triggerDepth: "m",
  triggerTravel: "m",
  windowWidth: "m",
  windowHeight: "m",
  windowThickness: "m",
  length: "m",
  depth: "m",
  height: "m",
  topThickness: "m",
  inlayProud: "m",
  toeKick: "m",
  toeRecess: "m",
  beltLength: "m",
  beltWidth: "m",
  beltThickness: "m",
  scannerLength: "m",
  scannerWidth: "m",
  packingLength: "m",
  ledgeDepth: "m",
  ledgeThickness: "m",
  baggingReach: "m",
  baggingRadius: "m",
  wireDiameter: "m",
  mass: "kg",
};
