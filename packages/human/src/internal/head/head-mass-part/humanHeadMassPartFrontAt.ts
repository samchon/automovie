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
 */
export function humanHeadMassPartFrontAt(
  part: IAutoMovieViewPart,
  y: number,
  z: number,
): number {
  return humanHeadMassPartFrontReading(part, y, z).forward;
}
