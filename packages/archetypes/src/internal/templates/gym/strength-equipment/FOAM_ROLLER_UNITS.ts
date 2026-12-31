import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFoamRoller } from "../../../../templates/gym/AutoMovieArchetypeFoamRoller";

/** The unit of each dimension of a foam roller. */
export const FOAM_ROLLER_UNITS: Readonly<
  Record<AutoMovieArchetypeFoamRoller.Dimension, AutoMovieModelUnit>
> = { length: "m", diameter: "m", bore: "m", mass: "kg" };
