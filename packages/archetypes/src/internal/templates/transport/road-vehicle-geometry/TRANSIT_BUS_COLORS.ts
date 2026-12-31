import type { AutoMovieArchetypeTransitBus } from "../../../../templates/vehicles/AutoMovieArchetypeTransitBus";

/** Authored colors of a transit bus, which its author may replace. */
export const TRANSIT_BUS_COLORS: Readonly<Record<AutoMovieArchetypeTransitBus.Colored, string>> = {
  body: "#bfcccf",
  dark: "#2d343a",
  glass: "#48616d",
  seats: "#306f80",
  poles: "#e5b229",
  driverSeat: "#3a4046",
};
