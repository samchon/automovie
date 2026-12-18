import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";

/**
 * Unit shared by the seat-height input, band and record.
 */
export const RAIL_CARRIAGE_UNITS: Readonly<
  Record<AutoMovieArchetypeRailCarriage.Dimension, AutoMovieModelUnit>
> = {
  seatHeight: "m",
};
