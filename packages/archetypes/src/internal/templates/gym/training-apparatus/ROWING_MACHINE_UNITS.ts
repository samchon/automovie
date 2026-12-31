import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRowingMachine } from "../../../../templates/gym/AutoMovieArchetypeRowingMachine";

/** Each rowing machine dimension's unit. */
export const ROWING_MACHINE_UNITS: Readonly<
  Record<AutoMovieArchetypeRowingMachine.Dimension, AutoMovieModelUnit>
> = {
  seatHeight: "m",
  length: "m",
  width: "m",
  handleWidth: "m",
  rail: "m",
  seatWidth: "m",
  seatDepth: "m",
  seatThickness: "m",
  reach: "m",
  plateWidth: "m",
  plateHeight: "m",
  plateThickness: "m",
  tilt: "degrees",
  grip: "m",
  footDepth: "m",
  caseWidth: "m",
  caseHeight: "m",
  caseDepth: "m",
  handleRise: "m",
  handleInset: "m",
  plateInset: "m",
  plateGap: "m",
  seatTravel: "m",
  handleTravel: "m",
  mass: "kg",
  chain: "m",
  fanDiameter: "m",
  fanThickness: "m",
  fanOpening: "m",
  fanStay: "m",
};
