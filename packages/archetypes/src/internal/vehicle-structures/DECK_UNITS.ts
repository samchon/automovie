import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";

/** Each dimension's unit, which its band or limit shares. */
export const DECK_UNITS: Readonly<
  Record<AutoMovieArchetypeDeck.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  plate: "m",
  minBeam: "m",
  height: "m",
  toprail: "m",
  wall: "m",
  rail: "m",
  lowest: "m",
  opening: "m",
  spacing: "m",
  breadth: "m",
  thickness: "m",
  mass: "kg",
};
