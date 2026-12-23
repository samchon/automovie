import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";

/** Each padel court dimension's unit. */
export const PADEL_COURT_UNITS: Readonly<
  Record<AutoMovieArchetypePadelCourt.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  net: "m",
  netEnd: "m",
  netBand: "m",
  netBandThickness: "m",
  netMesh: "m",
  twine: "m",
  post: "m",
  postHeight: "m",
  wall: "m",
  step: "m",
  panel: "m",
  sheet: "m",
  fence: "m",
  endFence: "m",
  openingWidth: "m",
  openingHeight: "m",
  mesh: "m",
  wire: "m",
  frame: "m",
  netDensity: "",
  fenceDensity: "",
  mass: "kg",
};
