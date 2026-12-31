import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSquid } from "../../../../templates/animals/AutoMovieArchetypeSquid";

/** Units of the measurements. */
export const SQUID_UNITS: Readonly<
  Record<AutoMovieArchetypeSquid.DrawKey, AutoMovieModelUnit>
> = {
  mantleLength: "m",
  mantleDiameter: "m",
  finSpan: "m",
  armLength: "m",
  tentacleLength: "m",
  mass: "kg",
  arms: "",
  armLinks: "",
  tentacleLinks: "",
  mantleStations: "",
};
