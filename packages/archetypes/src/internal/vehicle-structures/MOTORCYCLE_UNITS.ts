import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const MOTORCYCLE_UNITS: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Dimension, AutoMovieModelUnit>
> = {
  seatHeight: "m",
  wheelbase: "m",
  width: "m",
  wheelDiameter: "m",
  frontWheelDiameter: "m",
  tyreWidth: "m",
  frontTyreWidth: "m",
  rake: "degrees",
  trail: "m",
  groundClearance: "m",
  gripDiameter: "m",
  footrestHeight: "m",
  seatWidth: "m",
  seatDepth: "m",
  pegRadius: "m",
  forkRise: "m",
  forkBack: "m",
  bodyWidth: "m",
  tyreGap: "m",
  seatBack: "m",
  steeringLock: "degrees",
  lean: "degrees",
  pegAhead: "m",
  pegLength: "m",
  boardWidth: "m",
  shieldThickness: "m",
  pedestal: "m",
  mass: "kg",
};
