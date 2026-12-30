import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";

/** The unit of each size of a lacrosse crosse. */
export const LACROSSE_CROSSE_UNITS: Readonly<
  Record<AutoMovieArchetypeLacrosseCrosse.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  laces: "",
  width: "m",
  depth: "m",
  rim: "m",
  string: "m",
  pocketDepth: "m",
  ballDiameter: "m",
  mass: "kg",
  meshFoot: "m",
  rimReach: "m",
  stringRun: "m",
  ballSeat: "m",
};
