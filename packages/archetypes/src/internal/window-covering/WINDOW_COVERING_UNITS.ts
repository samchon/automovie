import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWindowCovering } from "../../models/architecture/interior/AutoMovieArchetypeWindowCovering";

/** Units of the window covering measurements. */
export const WINDOW_COVERING_UNITS: Readonly<
  Record<AutoMovieArchetypeWindowCovering.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  drop: "m",
  mountHeight: "m",
  wandLength: "m",
  wandDiameter: "m",
  panelWidth: "m",
  panelThickness: "m",
  rodDiameter: "m",
  drawTravel: "m",
  headHeight: "m",
  headDepth: "m",
  slatPitch: "m",
  slatDepth: "m",
  slatThickness: "m",
  bottomHeight: "m",
  tiltTravel: "degrees",
  cordLength: "m",
  cordDiameter: "m",
  mass: "kg",
};
