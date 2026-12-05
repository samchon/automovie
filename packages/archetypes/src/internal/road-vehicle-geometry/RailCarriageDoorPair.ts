import { RAIL_CARRIAGE_DOORS } from "./RAIL_CARRIAGE_DOORS";

/** Leader, moving toward +Z, then follower, moving toward −Z. */
export type RailCarriageDoorPair = (typeof RAIL_CARRIAGE_DOORS)[keyof typeof RAIL_CARRIAGE_DOORS][number];
