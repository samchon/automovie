import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSwimFin } from "../../models/props/equipment/AutoMovieArchetypeSwimFin";

/** Each dimension's unit, which its band shares. */
export const SWIM_FIN_UNITS: Readonly<
  Record<AutoMovieArchetypeSwimFin.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  mass: "kg",
  bladeThickness: "m",
  footLength: "m",
  footWidth: "m",
  footHeight: "m",
  wall: "m",
  heelReach: "m",
  ankleReach: "m",
  roofLength: "m",
  counterHeight: "m",
};
