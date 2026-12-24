import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";

/** Each wicket dimension's unit. */
export const CRICKET_WICKET_UNITS: Readonly<
  Record<AutoMovieArchetypeCricketWicket.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  diameter: "m",
  buried: "m",
  groove: "m",
  barrelLength: "m",
  barrelDiameter: "m",
  longSpigot: "m",
  shortSpigot: "m",
  spigotDiameter: "m",
  mass: "kg",
};
