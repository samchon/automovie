import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { OAR_COLORS } from "./OAR_COLORS";

/** Authored colors of an open boat, which its author may replace. */
export const BOAT_COLORS: Readonly<
  Record<AutoMovieArchetypeBoat.Colored, string>
> = {
  ...OAR_COLORS,
  hull: "#2f5d50",
  wood: "#a07a4a",
};
