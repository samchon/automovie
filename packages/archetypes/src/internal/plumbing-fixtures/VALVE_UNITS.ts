import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";

/** Each dimension's unit, which its model's figure shares. */
export const VALVE_UNITS: Readonly<
  Record<AutoMovieArchetypeValve.Dimension, AutoMovieModelUnit>
> = {
  bore: "m",
  height: "m",
  wheel: "m",
  pipeLength: "m",
  pipeWall: "m",
  bodyDiameter: "m",
  bodyLength: "m",
  gateThickness: "m",
  stemLead: "m",
  bonnetDiameter: "m",
  bonnetHeight: "m",
  stemDiameter: "m",
  rimDiameter: "m",
  spokeDiameter: "m",
  mass: "kg",
};
