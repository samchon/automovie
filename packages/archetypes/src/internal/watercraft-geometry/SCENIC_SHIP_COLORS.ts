import type { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { OAR_COLORS } from "./OAR_COLORS";

/** Authored colors of a scenic ship, which its author may replace; its hull's follows what it is built of. */
export const SCENIC_SHIP_COLORS: Readonly<
  Record<Exclude<AutoMovieArchetypeScenicShip.Colored, "hull">, string>
> = {
  ...OAR_COLORS,
  bottom: "#8b4e35",
  rail: "#beac8d",
  helm: "#695442",
  metal: "#3b3f45",
  spars: "#604331",
  sails: "#e5d5b7",
  house: "#d8dadd",
  window: "#557485",
  benches: "#ad7d4e",
  supports: "#715338",
};
