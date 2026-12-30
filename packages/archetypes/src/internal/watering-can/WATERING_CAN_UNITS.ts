import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWateringCan } from "../../models/props/container/AutoMovieArchetypeWateringCan";

/** Units of the watering can's measurements. */
export const WATERING_CAN_UNITS: Readonly<
  Record<AutoMovieArchetypeWateringCan.Dimension, AutoMovieModelUnit>
> = {
  bodyDiameter: "m",
  bodyHeight: "m",
  wallThickness: "m",
  fillDiameter: "m",
  spoutRootHeight: "m",
  spoutRise: "m",
  spoutReach: "m",
  spoutRootDiameter: "m",
  spoutTipDiameter: "m",
  roseDiameter: "m",
  roseLength: "m",
  handleDiameter: "m",
  rearHandleReach: "m",
  rearHandleTop: "m",
  rearHandleBottom: "m",
  topHandleRise: "m",
  topHandleSpan: "m",
  gripLength: "m",
  gripClearance: "m",
  mass: "kg",
  bodyRadius: "m",
  outletSide: "degrees",
  outletHalf: "m",
  rootBore: "m",
  chordHeight: "m",
  halfChord: "m",
  cornerAngle: "degrees",
  cornerRise: "m",
};
