import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedRootCircle } from "../quadruped-anatomy/IQuadrupedRootCircle";
import { intersectQuadrupedRootCircles } from "../quadruped-anatomy/intersectQuadrupedRootCircles";
import type { prepareQuadrupedDistalFit } from "../quadruped-anatomy/prepareQuadrupedDistalFit";
import type { IQuadrupedSupportKey } from "./IQuadrupedSupportKey";

/**
 * Find a common body displacement before a descent or a swing is committed.
 * The closest point of a circular cell is the preference itself, a normal
 * projection, or a vertex. Test each witness against every actual branch.
 * Keep the neutral bend as a first pass only where a limb could lock.
 * A clinical minimum bend already excludes that singular configuration.
 *
 * Compare two witnesses only, the closest body position and the closest
 * one preserving every swing target. The latter wins if it does not
 * increase the squared displacement of the root and the four feet in
 * metres. Minimising over arbitrary partial foot corrections can switch
 * the loaded chain to a disconnected fold between successive keys.
 */
export function fitQuadrupedSupportKey(
  limbs: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, ReturnType<ReturnType<typeof prepareQuadrupedDistalFit>["support"]>>>,
  preferred: number,
  floor: number,
): IQuadrupedSupportKey | undefined {
  const circles: IQuadrupedRootCircle[] = Object.values(limbs).flatMap(
    (limb) => limb.circles,
  );
  let best: IQuadrupedSupportKey | undefined;
  let closest: number = Infinity;
  let moved: number = Infinity;
  let exact: IQuadrupedSupportKey | undefined;
  let unchanged: number = Infinity;
  for (const preserve of [true, false]) {
    test(Math.max(preferred, floor), 0, preserve);
    if (moved === 0) return best;
    for (const [index, first] of circles.entries()) {
      const { y, z, radius } = first;
      const d: number = Math.hypot(y - preferred, z);
      if (d > 0)
        test(y + radius * (preferred - y) / d, z - radius * z / d, preserve);
      if (Math.abs(floor - y) <= radius) {
        const half: number = Math.sqrt(
          (radius - (floor - y)) * (radius + (floor - y)),
        );
        test(floor, z - half, preserve);
        test(floor, z + half, preserve);
      }
      for (let i: number = 0; i < index; ++i)
        intersectQuadrupedRootCircles(first, circles[i]!, (height, shift) => test(height, shift, preserve));
    }
    if (best !== undefined) return unchanged <= moved ? exact : best;
  }
  return undefined;

  function test(height: number, shift: number, preserve: boolean): void {
    const distance: number = Math.hypot(height - preferred, shift);
    if (height < floor || distance >= unchanged) return;
    // Once a closer root is known, this candidate can only improve
    // the witness with all four feet fixed. Check the reach disks
    // before solving any fold, then stop at the first displaced foot.
    const fixed: boolean = distance >= closest;
    if (!limbs.leftFore.within(height, shift, fixed) || !limbs.rightFore.within(height, shift, fixed) ||
      !limbs.leftHind.within(height, shift, fixed) || !limbs.rightHind.within(height, shift, fixed)) return;
    const leftFore = limbs.leftFore.read(height, shift, preserve);
    if (leftFore === undefined || (fixed && leftFore.offset !== 0)) return;
    const rightFore = limbs.rightFore.read(height, shift, preserve);
    if (rightFore === undefined || (fixed && rightFore.offset !== 0)) return;
    const leftHind = limbs.leftHind.read(height, shift, preserve);
    if (leftHind === undefined || (fixed && leftHind.offset !== 0)) return;
    const rightHind = limbs.rightHind.read(height, shift, preserve);
    if (rightHind === undefined || (fixed && rightHind.offset !== 0)) return;
    const intact: boolean = leftFore.offset === 0 && rightFore.offset === 0 &&
      leftHind.offset === 0 && rightHind.offset === 0;
    const key: IQuadrupedSupportKey = {
      height,
      shift,
      limbs: { leftFore, rightFore, leftHind, rightHind },
    };
    if (intact) {
      exact = key;
      unchanged = distance;
    }
    if (distance < closest) {
      best = key;
      closest = distance;
      moved = intact ? distance : Math.hypot(
        distance, leftFore.offset, rightFore.offset, leftHind.offset, rightHind.offset,
      );
    }
  }
}
