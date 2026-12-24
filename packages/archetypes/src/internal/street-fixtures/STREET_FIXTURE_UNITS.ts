import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStreetFixture } from "../../models/architecture/structure/AutoMovieArchetypeStreetFixture";

/** Metres for every length, kilograms for `mass` and degrees for `nutTurn`. */
export const STREET_FIXTURE_UNITS: Readonly<
  Record<AutoMovieArchetypeStreetFixture.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  nozzleHeight: "m",
  pumperReach: "m",
  hoseReach: "m",
  pumperBore: "m",
  hoseBore: "m",
  nut: "m",
  nutHeight: "m",
  nutTurn: "degrees",
  base: "m",
  foot: "m",
  tip: "m",
  wall: "m",
  baseHeight: "m",
  top: "m",
  head: "m",
  headHeight: "m",
  blankThickness: "m",
  mass: "kg",
};
