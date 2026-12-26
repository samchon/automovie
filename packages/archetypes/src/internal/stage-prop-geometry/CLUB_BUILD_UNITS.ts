import type { AutoMovieModelUnit } from "@automovie/interface";

import type { ClubDimension } from "./ClubDimension";

/**
 * The unit of every dimension of either club.
 */
export const CLUB_BUILD_UNITS: Readonly<
  Record<ClubDimension, AutoMovieModelUnit>
> = {
  length: "m",
  diameter: "m",
  handleDiameter: "m",
  handleLength: "m",
  barrelLength: "m",
  knobDiameter: "m",
  knobLength: "m",
  tipDiameter: "m",
  tipLength: "m",
  hands: "m",
  hold: "m",
  gripLength: "m",
  sweet: "m",
  mass: "kg",
};
