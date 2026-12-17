import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import { QUADRUPED_BARREL_NEWTON } from "./QUADRUPED_BARREL_NEWTON";
import { arcQuadrupedBarrel } from "./arcQuadrupedBarrel";

/**
 * The parametric angle down a flank whose surface length from the dorsal line
 * is a given length: Newton's iteration on `arc`, whose derivative is the
 * point's speed.
 *
 * @param section The section.
 * @param length The surface length, metres, from zero to half the girth.
 * @returns The parametric angle from the dorsal line, radians.
 */
export function sweepQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  length: number,
): number {
  let t: number = (2 * length) / (section.halfWidth + section.halfDepth);
  for (let k: number = 0; k < QUADRUPED_BARREL_NEWTON; k++)
    t -=
      (arcQuadrupedBarrel(section, t) - length) /
      Math.hypot(
        section.halfWidth * Math.cos(t),
        section.halfDepth * Math.sin(t),
      );
  return t;
}
