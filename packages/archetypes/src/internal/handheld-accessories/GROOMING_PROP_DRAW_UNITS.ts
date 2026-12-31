import type { AutoMovieModelUnit } from "@automovie/interface";

import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import { LIPSTICK_CUTS } from "./LIPSTICK_CUTS";

/** Units used consistently in applicable bands and complete model records. */
export const GROOMING_PROP_DRAW_UNITS: Readonly<
  Record<GroomingPropDrawDimension, AutoMovieModelUnit>
> = {
  ...LIPSTICK_CUTS.units,
  length: "m",
  width: "m",
  thickness: "m",
  mass: "kg",
  capLength: "m",
  capDiameter: "m",
  capTravel: "degrees",
  headLength: "m",
  headHeight: "m",
  headWidth: "m",
  caseLength: "m",
  exposure: "m",
  tipDiameter: "m",
  toothHeight: "m",
  toothWidth: "m",
  toothGap: "m",
  toothThickness: "m",
  baseLength: "m",
  bore: "m",
  turn: "degrees",
  pivot: "degrees",
  bladeRise: "m",
  bristleHeight: "m",
  tuftGap: "m",
};
