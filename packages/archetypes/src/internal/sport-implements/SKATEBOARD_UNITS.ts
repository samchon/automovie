import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSkateboard } from "../../models/sport/equipment/AutoMovieArchetypeSkateboard";

/** Each skateboard dimension's unit. */
export const SKATEBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSkateboard.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  wheelbase: "m",
  thickness: "m",
  truck: "m",
  wheel: "m",
  tread: "m",
  baseplate: "m",
  nose: "m",
  tail: "m",
  kick: "degrees",
  corner: "m",
  pop: "m",
  lean: "degrees",
  pivot: "degrees",
  noseReach: "m",
  tailReach: "m",
  mass: "kg",
};
