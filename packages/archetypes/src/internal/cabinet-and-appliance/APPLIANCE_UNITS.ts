import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";

/** Units of the recorded appliance dimensions. */
export const APPLIANCE_UNITS: Readonly<
  Record<AutoMovieArchetypeAppliance.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  pullHeight: "m",
  cavityHeight: "m",
  cavityWidth: "m",
  cavityDepth: "m",
  door: "m",
  drumFlat: "m",
  drumDepth: "m",
  lipRadius: "m",
  mass: "kg",
};
