import type { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";

/** Authored colors of a rail carriage, which its author may replace. */
export const RAIL_CARRIAGE_COLORS: Readonly<Record<AutoMovieArchetypeRailCarriage.Colored, string>> = {
  body: "#bfc8ce",
  under: "#363d46",
  glass: "#526d7e",
  seats: "#326878",
};
