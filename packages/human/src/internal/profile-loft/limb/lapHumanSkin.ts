import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

/** How far a skin lies under the common one after a share of the lap, in millimetres. */
export function lapHumanSkin(share: number): number {
  return DEPTH * U.smoothstepBetween(0, 1, 2 * share - 1);
}

/**
 * Two parts that are one skin change places over a lap: one comes up from this
 * depth and lies in the skin from the middle of the lap on, where the other
 * starts to go under it. Were both partly under at one place, a groove would run
 * round the lids and the lips, since a union fills nothing between parallel skins.
 */
const DEPTH: number = 0.6;
