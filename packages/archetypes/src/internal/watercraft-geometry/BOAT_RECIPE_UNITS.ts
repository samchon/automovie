import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BOAT_RECIPE_UNITS: Readonly<
  Record<AutoMovieArchetypeBoat.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  beam: "m",
  depth: "m",
  draft: "m",
  endHeight: "m",
  seatHeight: "m",
  bladeLength: "m",
  bladeWidth: "m",
  mass: "kg",
  parallel: "m",
  bottomBoard: "m",
  plank: "m",
  post: "m",
  rail: "m",
  floorWidth: "",
  floorLength: "",
  floorBoard: "m",
  thwartDepth: "m",
  seatBoard: "m",
  ledge: "m",
  transomWidth: "",
  transomBoard: "m",
  lock: "m",
  lockStep: "m",
  lockAft: "m",
  oarInboard: "m",
  oarLength: "m",
  loom: "m",
  gripDiameter: "m",
  gripLength: "m",
  bladeThickness: "m",
  bladeClear: "m",
  oarSweep: "degrees",
  lockOverSeat: "m",
  forwardThwart: "m",
  sternThwart: "m",
  bowSeatAhead: "m",
  sternSeatAstern: "m",
  thwartRoom: "m",
  thwartBelow: "m",
};
