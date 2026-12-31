import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWristRoller } from "../../../../templates/gym/AutoMovieArchetypeWristRoller";

/** The unit of each dimension of a wrist roller. */
export const WRIST_ROLLER_UNITS: Readonly<
  Record<AutoMovieArchetypeWristRoller.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  hand: "m",
  core: "m",
  strap: "m",
  cord: "m",
  clip: "m",
  mass: "kg",
  middle: "m",
  rise: "m",
};
