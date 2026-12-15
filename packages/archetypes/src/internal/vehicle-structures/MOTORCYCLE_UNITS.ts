import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMotorcycle } from "../../vehicles/land/AutoMovieArchetypeMotorcycle";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const MOTORCYCLE_UNITS: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  seatHeight: "m",
  wheelbase: "m",
  width: "m",
  wheelDiameter: "m",
  frontWheelDiameter: "m",
  gripDiameter: "m",
  footrestHeight: "m",
  mass: "kg",
};
