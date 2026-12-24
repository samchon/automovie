import type { AutoMovieArchetypeStageFittedCarrier } from "../../models/props/equipment/AutoMovieArchetypeStageFittedCarrier";
import { STAGE_FITTED_CARRIER_GAP } from "./STAGE_FITTED_CARRIER_GAP";
import { STAGE_FITTED_CARRIER_WALL } from "./STAGE_FITTED_CARRIER_WALL";

/** The carrier's walls and clearance where its author says nothing, metres. */
export const STAGE_FITTED_CARRIER_REFERENCE = {
  wall: STAGE_FITTED_CARRIER_WALL,
  gap: STAGE_FITTED_CARRIER_GAP,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeStageFittedCarrier.Dimension, number>>
>;
