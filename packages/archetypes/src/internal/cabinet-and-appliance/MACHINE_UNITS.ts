import type { AutoMovieModelUnit } from "@automovie/interface";

import type { MachineDimension } from "./MachineDimension";

/** Units of the recorded machine dimensions. */
export const MACHINE_UNITS: Readonly<
  Record<MachineDimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  mass: "kg",
};
