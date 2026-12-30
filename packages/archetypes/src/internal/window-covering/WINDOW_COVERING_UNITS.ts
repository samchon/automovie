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
  wallGap: "m",
  panelWidth: "m",
  hemWidth: "m",
  hemThickness: "m",
  length: "m",
  thickness: "m",
  arealMass: "kg/m2",
  rodDiameter: "m",
  drawTravel: "m",
  headHeight: "m",
  headDepth: "m",
  slatCount: "",
  spacings: "",
  slatDepth: "m",
  slatThickness: "m",
  stackPitch: "m",
  bottomHeight: "m",
  tiltTravel: "degrees",
  cordLength: "m",
  cordDiameter: "m",
  tasselLength: "m",
  tasselDiameter: "m",
  mass: "kg",
};
