import type { AutoMovieArchetypeCableCar } from "../../models/vehicles/rail/AutoMovieArchetypeCableCar";

/** Authored colors of a cable car, which its author may replace. */
export const CABLE_CAR_COLORS: Readonly<
  Record<AutoMovieArchetypeCableCar.Colored, string>
> = {
  paint: "#c23b2c",
  frame: "#d9dcdf",
  glass: "#a9c7d6",
  hanger: "#3a3f45",
  floor: "#4a4f55",
  benches: "#6b4a35",
};
