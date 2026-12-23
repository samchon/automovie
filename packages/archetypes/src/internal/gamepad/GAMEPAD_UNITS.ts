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
  stickTilt: "degrees",
  dPadSize: "m",
  buttonDiameter: "m",
  buttonTravel: "m",
  controlSpread: "m",
  triggerWidth: "m",
  triggerLength: "m",
  triggerTravel: "degrees",
  controlAcross: "m",
  controlAlong: "m",
  controlGap: "m",
  stickRise: "m",
  stickLean: "degrees",
  stickDip: "m",
  mass: "kg",
};
