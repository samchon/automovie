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
  grooveWidth: "m",
  crown: "m",
  footRun: "m",
  topRun: "m",
  grooveFoot: "degrees",
  grooveTop: "degrees",
  barrelLength: "m",
  barrelDiameter: "m",
  longSpigot: "m",
  shortSpigot: "m",
  spigotDiameter: "m",
  mass: "kg",
};
