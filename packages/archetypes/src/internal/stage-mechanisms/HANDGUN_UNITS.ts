import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const HANDGUN_UNITS: Readonly<
  Record<AutoMovieArchetypeHandgun.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  height: "m",
  width: "m",
  sightRadius: "m",
  triggerReach: "m",
  triggerTravel: "m",
  gripDepth: "m",
  barrel: "m",
  ball: "m",
  load: "kg",
  mass: "kg",
};
