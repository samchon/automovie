import type { IAutoMovieViewPart } from "@automovie/interface";

import { humanHeadMassPartFrontReading } from "./humanHeadMassPartFrontReading";

/**
 * Forward attachment on the mass's actual original level-section curves,
 * at a world height and lateral place. Both outlines and quarter fullness
 * use their common engine source owner, including the authored origin.
 * This reads no mesh, completed skin or compensating parent-foot move.
 *
 * @param part The actual head mass source used by this composition.
 * @param y Height, mm.
 * @param z Lateral place, mm; its side does not matter.
 * @returns Forward place, mm. Invalid support or an outside lateral place throws.
 *
 * @evidence contracts/common.md#principled-implementation Inverts the actual mass's native forward conic branch at the requested lateral coordinate.
 * @evidence contracts/common.md#clear-and-simple-design Shares the complete original section reader with frontRadiusAt.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No realized skin, reference fit or output projection supplies the point.
 * @evidence contracts/common.md#meaningful-documentation States calibration units and the current symmetric level-section premise.
 * @evidence contracts/performance.md#efficient-algorithms Original scalar preparation and a bounded fifty-step monotone inversion.
 * @evidence contracts/performance.md#reuse-equivalent-work Point and curvature use the same prepared section and phase reading.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources Returns one scalar and retains no source globally.
 */
export function humanHeadMassPartFrontAt(
  part: IAutoMovieViewPart,
  y: number,
  z: number,
): number {
  return humanHeadMassPartFrontReading(part, y, z).forward;
}
