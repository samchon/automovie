import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRailCarriage } from "../../vehicles/rail/AutoMovieArchetypeRailCarriage";

/**
 * Unit shared by the seat-height input, band and record.
 */
export const RAIL_CARRIAGE_UNITS: Readonly<
  Record<
    AutoMovieArchetypeRailCarriage.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  seatHeight: "m",
};
