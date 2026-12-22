import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeGamepad } from "../../models/props/instrument/AutoMovieArchetypeGamepad";

/** Units of the gamepad measurements. */
export const GAMEPAD_UNITS: Readonly<
  Record<AutoMovieArchetypeGamepad.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  bodyDepth: "m",
  bodyHeight: "m",
  gripDiameter: "m",
  gripLength: "m",
  stickDiameter: "m",
  stickHeight: "m",
  stickSpread: "m",
  dPadSize: "m",
  buttonDiameter: "m",
  controlSpread: "m",
  triggerWidth: "m",
  triggerTravel: "m",
  mass: "kg",
};
