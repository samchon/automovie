import type { WalkStationHorizontalPoint } from "../walk-tempo/WalkStationHorizontalPoint";

/**
 * Read the displayed root's horizontal coordinates at an action-local second.
 */
export type WalkStationHorizontalRoot = (
  t: number,
) => WalkStationHorizontalPoint;
