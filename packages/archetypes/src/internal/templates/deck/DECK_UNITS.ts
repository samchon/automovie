import type { AutoMovieModelUnit } from "@automovie/interface";

import type { DeckDimension } from "./DeckDimension";

export const DECK_UNITS: Readonly<Record<DeckDimension, AutoMovieModelUnit>> = {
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
