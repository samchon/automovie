import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHighChair } from "../../models/furniture/AutoMovieArchetypeHighChair";

/** Metres for the chair and seat geometry and kilograms for body mass. */
export const HIGH_CHAIR_UNITS: Readonly<
  Record<AutoMovieArchetypeHighChair.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  seatHeight: "m",
  seatWidth: "m",
  seatDepth: "m",
  leg: "m",
  shell: "m",
  sideHeight: "m",
  trayWidth: "m",
  trayDepth: "m",
  trayThickness: "m",
  trayRoom: "m",
  mass: "kg",
};
