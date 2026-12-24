import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";

/** Metres for body and door geometry, degrees for turns, kilograms for mass. */
export const SAFE_UNITS: Readonly<
  Record<AutoMovieArchetypeSafe.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  clearHeight: "m",
  clearWidth: "m",
  door: "m",
  wall: "m",
  shelfThickness: "m",
  swing: "degrees",
  handleHeight: "m",
  handleInset: "m",
  handleLength: "m",
  handleDiameter: "m",
  handleClearance: "m",
  handleTurn: "degrees",
  dialHeight: "m",
  dialDiameter: "m",
  dialDepth: "m",
  dialTurn: "degrees",
  mass: "kg",
};
