import type { WalkStationHorizontalPoint } from "./WalkStationHorizontalPoint";

/*
 * Read the displayed root's horizontal coordinates at an action-local second.
 */
export type WalkStationHorizontalRoot = (
  t: number,
) => WalkStationHorizontalPoint;
