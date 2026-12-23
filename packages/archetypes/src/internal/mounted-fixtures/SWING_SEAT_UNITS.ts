import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";

/** Units of the swing's hanging seat. */
export const SWING_SEAT_UNITS: Readonly<
  Record<AutoMovieArchetypeSwing.SeatDimension, AutoMovieModelUnit>
> = {
  pivot: "m",
  clearance: "m",
  length: "m",
  width: "m",
  depth: "m",
  mass: "kg",
  grip: "m",
  gripLength: "m",
  thickness: "m",
  chainDiameter: "m",
};
