import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";

/** The unit of each size of a field hockey stick. */
export const FIELD_HOCKEY_STICK_UNITS: Readonly<
  Record<AutoMovieArchetypeFieldHockeyStick.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  toeLength: "m",
  width: "m",
  depth: "m",
  edge: "m",
  ridge: "m",
  handleDiameter: "m",
  gripLength: "m",
  mass: "kg",
  across: "m",
  gauge: "m",
};
