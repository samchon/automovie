import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCableCar } from "../../models/vehicles/rail/AutoMovieArchetypeCableCar";

/** Units of the measurements. */
export const CABLE_CAR_UNITS: Readonly<
  Record<AutoMovieArchetypeCableCar.Dimension, AutoMovieModelUnit>
> = {
  hangerLength: "m",
  hangerDiameter: "m",
  cabinLength: "m",
  cabinWidth: "m",
  cabinHeight: "m",
  wall: "m",
  sill: "m",
  doorWidth: "m",
  seatHeight: "m",
  seatDepth: "m",
  mass: "kg",
};
