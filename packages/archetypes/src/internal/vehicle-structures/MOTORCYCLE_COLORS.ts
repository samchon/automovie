import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/** Authored colors of a motorcycle or a scooter, which its author may replace. */
export const MOTORCYCLE_COLORS: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Colored, string>
> = {
  paint: "#a33a2c",
  steel: "#55595f",
  alloy: "#8a8d91",
  tyres: "#22262b",
  seat: "#22262b",
  floorboard: "#55595f",
  lampShell: "#22262b",
};
