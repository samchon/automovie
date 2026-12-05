import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * The shorthand every construction uses.
 */
const v: typeof AutoMovieEngineVector3.create = AutoMovieEngineVector3.create;

/**
 * Painted steel.
 */
const STEEL: string = "#8f979e";

/**
 * A wooden carcass.
 */
const WOOD: string = "#9b7a55";

export const StorageConstructionData = {
  v,
  STEEL,
  WOOD,
} as const;
