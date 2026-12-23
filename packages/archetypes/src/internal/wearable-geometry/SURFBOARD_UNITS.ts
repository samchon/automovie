import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";

/** Each dimension's unit, which any model's figure for it shares. */
export const SURFBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSurfboard.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  deckLength: "m",
  deckWidth: "m",
  frontWidth: "m",
  rearWidth: "m",
  gauge: "m",
  noseWidth: "m",
  tailWidth: "m",
  tipWidth: "m",
  tailBlock: "m",
  tipThickness: "m",
  noseRise: "m",
  noseRocker: "m",
  tailRise: "m",
  tailRocker: "m",
  railRound: "m",
  footLength: "m",
  palmLength: "m",
  palmWidth: "m",
  trunkLength: "m",
  frontFoot: "m",
  rearFoot: "m",
  palmAhead: "m",
  palmSpacing: "m",
  proneBehind: "m",
  finHeight: "m",
  finBase: "m",
  finTip: "m",
  finSweep: "m",
  finThickness: "m",
  finRoot: "m",
  finInset: "m",
  sideFinInset: "m",
  sideFinSpacing: "m",
  finMass: "kg",
  mass: "kg",
};
