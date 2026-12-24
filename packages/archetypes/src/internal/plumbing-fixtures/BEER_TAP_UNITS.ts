import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBeerTap } from "../../models/architecture/interior/AutoMovieArchetypeBeerTap";

/** Each dimension's unit, which its band shares. */
export const BEER_TAP_UNITS: Readonly<
  Record<AutoMovieArchetypeBeerTap.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  columnDiameter: "m",
  baseDiameter: "m",
  headDiameter: "m",
  spacing: "m",
  faucetLength: "m",
  faucetOut: "m",
  faucetDrop: "m",
  studRise: "m",
  plate: "m",
  bodyWidth: "m",
  studWidth: "m",
  headWidth: "m",
  pull: "degrees",
  mass: "kg",
};
