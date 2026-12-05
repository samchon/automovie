import { AutoMovieEngineViewChain } from "@automovie/engine";
import type { IAutoMovieViewChain } from "@automovie/interface";

/**
 * The centroid of a section's area in its chart, `[u, v]` mm about the point the section is charted about.
 *
 * In polar form about that point the area is `A = (1/2) integral r^2 dt` and its first moments are `(1/3) integral r^3 cos t dt` and
 * `(1/3) integral r^3 sin t dt` (the triangle from the origin to an element of the boundary has area `r^2 dt / 2` and its centroid at
 * two thirds of `r`), integrated by the trapezoid rule over uniform phases, which converges fast on a periodic integrand.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The polar area and first-moment integrals of a star-shaped region, read on the engine's own chain radius.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One pass over uniform phases accumulating three sums.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A section the engine does not admit is refused; the mean of a few guide points is not used in place of the area's centroid.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the phases, a fixed count.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure measurement of one section coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one pair.
 */
export function humanF1TrunkCentreCentroid(section: IAutoMovieViewChain.ISection): [number, number] {
  if (section.fault !== null) throw new Error("trunk centre: the section is not admitted: " + section.fault);
  let [area, u, v]: [number, number, number] = [0, 0, 0];
  for (let j: number = 0; j < ROUND; ++j) {
    const t: number = (2 * Math.PI * j) / ROUND;
    const r: number = AutoMovieEngineViewChain.radius(section, t);
    area += r * r;
    u += r * r * r * Math.cos(t);
    v += r * r * r * Math.sin(t);
  }
  return [(2 * u) / (3 * area), (2 * v) / (3 * area)];
}

/**
 * Phases a section's area is integrated over.
 */
const ROUND: number = 1440;
