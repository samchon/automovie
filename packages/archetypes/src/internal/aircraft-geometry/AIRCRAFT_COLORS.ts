import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

/** Authored colors of an aircraft, which its author may replace. */
export const AIRCRAFT_COLORS: Readonly<Record<AutoMovieArchetypeAircraft.Colored, string>> = {
  body: "#ecebe6",
  struts: "#b9b9b4",
  tyres: "#1d1d1d",
  blades: "#2b2b2b",
  spinner: "#9b2328",
  glass: "#a9c4d6",
  trim: "#55595f",
  seats: "#7d7468",
  controls: "#26282b",
};
