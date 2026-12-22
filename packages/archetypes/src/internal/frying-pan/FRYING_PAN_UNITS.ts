import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";

/** Units of the frying-pan measurements. */
export const FRYING_PAN_UNITS: Readonly<
  Record<AutoMovieArchetypeFryingPan.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  depth: "m",
  floorDiameter: "m",
  wallThickness: "m",
  handleLength: "m",
  handleRise: "m",
  handleWidth: "m",
  handleThickness: "m",
  helperHandleLength: "m",
  helperHandleWidth: "m",
  helperHandleThickness: "m",
  mass: "kg",
};
