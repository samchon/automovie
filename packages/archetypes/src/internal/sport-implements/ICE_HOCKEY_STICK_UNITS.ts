import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";

/** The unit of each size of an ice hockey stick. */
export const ICE_HOCKEY_STICK_UNITS: Readonly<
  Record<AutoMovieArchetypeIceHockeyStick.Dimension, AutoMovieModelUnit>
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
  lean: "degrees",
};
