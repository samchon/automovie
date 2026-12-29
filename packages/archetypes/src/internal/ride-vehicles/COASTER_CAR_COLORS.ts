import type { AutoMovieArchetypeCoasterCar } from "../../models/vehicles/land/AutoMovieArchetypeCoasterCar";

/** Authored colors of a coaster car, which its author may replace. */
export const COASTER_CAR_COLORS: Readonly<Record<AutoMovieArchetypeCoasterCar.CarColored, string>> = {
  shell: "#a52026",
  upholstery: "#393b43",
  steel: "#8a8d91",
  wheels: "#24262a",
};
