import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";

/** Units of the recorded sanitary dimensions. */
export const SANITARY_UNITS: Readonly<
  Record<AutoMovieArchetypeSanitary.Dimension, AutoMovieModelUnit>
> = {
  rim: "m",
  basinDepth: "m",
  width: "m",
  depth: "m",
  length: "m",
  bowlWidth: "m",
  bowlDepth: "m",
  tapHeight: "m",
  tapReach: "m",
  tapOutlet: "m",
  seat: "m",
  seatDepth: "m",
  tankWidth: "m",
  tankDepth: "m",
  tankTop: "m",
  wellLength: "m",
  wellWidth: "m",
  waterDepth: "m",
  wellDepth: "m",
  interior: "m",
  wallHeight: "m",
  threshold: "m",
  control: "m",
  mass: "kg",
};
