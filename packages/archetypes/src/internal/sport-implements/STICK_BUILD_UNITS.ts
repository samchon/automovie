import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/**
 * The units of the recorded stick dimensions.
 */
export const STICK_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeStick.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  reach: "m",
  width: "m",
  depth: "m",
  mass: "kg",
  bladeThickness: "m",
  curve: "m",
  lie: "degrees",
  neck: "m",
  toeLength: "m",
  edge: "m",
  ridge: "m",
  gripLength: "m",
  handleDiameter: "m",
  swell: "m",
  toeDepth: "m",
  shoulder: "m",
  shoulderDepth: "m",
  camber: "m",
  crown: "m",
  bow: "m",
  rim: "m",
  string: "m",
  pocketDepth: "m",
  ballDiameter: "m",
  lean: "degrees",
  across: "m",
  gauge: "m",
  rimReach: "m",
  stringRun: "m",
  ballSeat: "m",
};
