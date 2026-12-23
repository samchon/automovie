import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";

/** The unit of each size of a fitted carrier. */
export const STAGE_FITTED_CARRIER_UNITS: Readonly<
  Record<AutoMovieArchetypeStageFittedCarrier.Dimension, "m" | "kg">
> = {
  mass: "kg",
  display: "m",
  gripLength: "m",
  guardThickness: "m",
  bladeWidth: "m",
  bladeThickness: "m",
  length: "m",
  opening: "m",
  openingDepth: "m",
  wall: "m",
  gap: "m",
};
