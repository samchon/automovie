import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeComputerMouse } from "../../models/props/instrument/AutoMovieArchetypeComputerMouse";

/** Units of the mouse and mousepad measurements. */
export const MOUSE_UNITS: Readonly<
  Record<AutoMovieArchetypeComputerMouse.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  height: "m",
  wheelRadius: "m",
  wheelWidth: "m",
  clickTravel: "m",
  padWidth: "m",
  padDepth: "m",
  padThickness: "m",
  mass: "kg",
};
