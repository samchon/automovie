import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTrapBar } from "../../../../templates/gym/AutoMovieArchetypeTrapBar";
import { BAR_SLEEVE_UNITS } from "./BAR_SLEEVE_UNITS";

/** The unit of each dimension of a trap bar. */
export const TRAP_BAR_UNITS: Readonly<
  Record<AutoMovieArchetypeTrapBar.Dimension, AutoMovieModelUnit>
> = {
  ...BAR_SLEEVE_UNITS,
  mass: "kg",
  width: "m",
  flat: "m",
  tube: "m",
  spacing: "m",
  handleDiameter: "m",
  raise: "m",
  reach: "m",
};
