import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";
import type { SIEGE_ARM_ESTIMATES } from "./SIEGE_ARM_ESTIMATES";
import { SIEGE_STRUCTURE_CORD_RADIUS } from "./SIEGE_STRUCTURE_CORD_RADIUS";
import { boxSiegeClearance } from "./boxSiegeClearance";
import { cradleSiegeStructure } from "./cradleSiegeStructure";
import { cylinderSiegeClearance } from "./cylinderSiegeClearance";
import { minimumSiegeClearance } from "./minimumSiegeClearance";
import { radiusSiegeClearance } from "./radiusSiegeClearance";

/**
 * Design a representable moving section at the complete support boundary.
 *
 * @param d Drawn source dimensions and complete degree travel interval.
 * @param e Existing authored frame/control stock; beam caps the moving
 *   diameter.
 * @returns Admitted moving radius, metres.
 */
export function radiusSiegeStructure(
  d: Readonly<
    Partial<Record<AutoMovieArchetypeSiegeEngine.Dimension, number>>
  >,
  e: typeof SIEGE_ARM_ESTIMATES,
): number {
  const height: number = d.axleHeight!;
  const long: number = d.armLength!;
  const first: number = -d.cocked!;
  const last: number = d.reach!;
  return radiusSiegeClearance(e.beam / 2, (
    radiusSiegeStructure: number,
  ): boolean => {
    if (
      cylinderSiegeClearance(
        { x: 0, y: height, z: -d.shortArm! },
        { x: 0, y: height, z: long },
        radiusSiegeStructure,
        height,
        first,
        last,
      ) <= 0
    )
      return false;
    for (const box of cradleSiegeStructure(height, long, radiusSiegeStructure))
      if (boxSiegeClearance(box.at, box.size, height, first, last) <= 0)
        return false;
    for (const offset of [0, height + radiusSiegeStructure - height])
      for (const sign of [-1, 1] as const)
        if (
          minimumSiegeClearance(
            height,
            offset,
            long + sign * SIEGE_STRUCTURE_CORD_RADIUS,
            first,
            last,
          ) <= 0
        )
          return false;
    return true;
  });
}
