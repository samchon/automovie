import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";

/** Authored colors of a car, which its author may replace. */
export const CAR_COLORS: Readonly<Record<AutoMovieArchetypeCar.Colored, string>> = {
  body: "#3f6c8f",
  doors: "#355c7a",
  glass: "#a9c4d6",
  seats: "#6f7f93",
  metal: "#c9ccd1",
  trim: "#22262b",
  column: "#55595f",
  tyres: "#22262b",
  engine: "#55595f",
  buckleButtons: "#b3261e",
};
