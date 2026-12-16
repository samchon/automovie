import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedRootCircle } from "../quadruped-anatomy/IQuadrupedRootCircle";
import type { prepareQuadrupedDistalFit } from "../quadruped-anatomy/prepareQuadrupedDistalFit";
import type { IQuadrupedSupportKey } from "./IQuadrupedSupportKey";

/**
 * Find a common body displacement before a descent or a swing is committed.
 * The closest point of a circular cell is the preference itself, a normal
 * projection, or a vertex. Test each witness against every actual branch.
 * Keep the neutral bend as a first pass only where a limb could lock.
 * A clinical minimum bend already excludes that singular configuration.
 */
export function fitQuadrupedSupportKey(
  limbs: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, ReturnType<ReturnType<typeof prepareQuadrupedDistalFit>["support"]>>>,
  preferred: number,
  floor: number,
): IQuadrupedSupportKey | undefined {
  const circles: IQuadrupedRootCircle[] = Object.values(limbs).flatMap((limb) => limb.circles);
  let best: IQuadrupedSupportKey | undefined;
  let cost: number = Infinity;
  for (const preserve of [true, false]) {
    test(Math.max(preferred, floor), 0, preserve);
    if (cost === 0) return best;
    for (const [index, first] of circles.entries()) {
      const { y, z, radius } = first;
      const d: number = Math.hypot(y - preferred, z);
      if (d > 0) test(y + radius * (preferred - y) / d, z - radius * z / d, preserve);
      if (Math.abs(floor - y) <= radius) {
        const half: number = Math.sqrt((radius - (floor - y)) * (radius + (floor - y)));
        test(floor, z - half, preserve);
        test(floor, z + half, preserve);
      }
      for (let i: number = 0; i < index; ++i) {
        const other = circles[i]!;
        const dy: number = other.y - y;
        const dz: number = other.z - z;
        const length: number = Math.hypot(dy, dz);
        if (length === 0 || length > radius + other.radius || length < Math.abs(radius - other.radius))
          continue;
        const along: number = (length * length + (radius - other.radius) * (radius + other.radius)) / (2 * length);
        const half: number = Math.sqrt(Math.max(0, (radius - along) * (radius + along)));
        test(y + (along * dy - half * dz) / length, z + (along * dz + half * dy) / length, preserve);
        test(y + (along * dy + half * dz) / length, z + (along * dz - half * dy) / length, preserve);
      }
    }
    if (best !== undefined) return best;
  }
  return undefined;

  function test(height: number, shift: number, preserve: boolean): void {
    const distance: number = Math.hypot(height - preferred, shift);
    if (height < floor || distance >= cost) return;
    const leftFore = limbs.leftFore.read(height, shift, preserve);
    if (leftFore === undefined) return;
    const rightFore = limbs.rightFore.read(height, shift, preserve);
    if (rightFore === undefined) return;
    const leftHind = limbs.leftHind.read(height, shift, preserve);
    if (leftHind === undefined) return;
    const rightHind = limbs.rightHind.read(height, shift, preserve);
    if (rightHind === undefined) return;
    best = { height, shift, limbs: { leftFore, rightFore, leftHind, rightHind } };
    cost = distance;
  }
}
