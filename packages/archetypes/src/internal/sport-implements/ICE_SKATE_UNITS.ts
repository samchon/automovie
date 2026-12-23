import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeIceSkate } from "../../models/sport/equipment/AutoMovieArchetypeIceSkate";

/** Each ice skate dimension's unit. */
export const ICE_SKATE_UNITS: Readonly<
  Record<AutoMovieArchetypeIceSkate.Dimension, AutoMovieModelUnit>
> = {
  foot: "m",
  blade: "m",
  width: "m",
  sole: "m",
  collar: "m",
  holder: "m",
  steel: "m",
  thickness: "m",
  wall: "m",
  quarter: "m",
  cuffLength: "m",
  cuffWidth: "m",
  toe: "m",
  flex: "degrees",
  holderLength: "m",
  holderWidth: "m",
  holderSpacing: "m",
  hollow: "m",
  rocker: "m",
  grind: "m",
  rise: "m",
  mass: "kg",
};
