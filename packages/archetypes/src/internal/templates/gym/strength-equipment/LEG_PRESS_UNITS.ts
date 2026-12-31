import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLegPress } from "../../../../templates/gym/AutoMovieArchetypeLegPress";

/** The unit of each dimension of a leg press. */
export const LEG_PRESS_UNITS: Readonly<
  Record<AutoMovieArchetypeLegPress.Dimension, AutoMovieModelUnit>
> = {
  incline: "degrees",
  rail: "m",
  gauge: "m",
  low: "m",
  ahead: "m",
  start: "m",
  travel: "m",
  tube: "m",
  mass: "kg",
  sledMass: "kg",
  seatHeight: "m",
  seatWidth: "m",
  seatDepth: "m",
  seatThickness: "m",
  backLength: "m",
  backThickness: "m",
  lean: "degrees",
  backRise: "m",
  plateWidth: "m",
  plateHeight: "m",
  plateThickness: "m",
  carriage: "m",
  pegLength: "m",
  peg: "m",
  pegRise: "m",
  load: "kg",
  stack: "m",
  disc: "m",
  holdSpacing: "m",
  holdHeight: "m",
  holdLength: "m",
  hold: "m",
};
