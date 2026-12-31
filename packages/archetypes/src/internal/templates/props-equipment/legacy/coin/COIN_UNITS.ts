import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCoin } from "../../../../../templates/props/AutoMovieArchetypeCoin";

/** Units of the coin measurements. */
export const COIN_UNITS: Readonly<
  Record<AutoMovieArchetypeCoin.Dimension, AutoMovieModelUnit>
> = { diameter: "m", thickness: "m", mass: "kg" };
