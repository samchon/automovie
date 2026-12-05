import type { ICrutchHeldLegStep } from "./crutchHeldLeg";

/**
 * A swept point's least signed distance from a flight's solid, in its
 * climb's vertical plane.
 *
 *   Over each level, the region below its height from where it begins to
 *   where the next begins, the distance is the least over the chord from one
 *   place to the other of the region's signed distance, which is convex
 *   along the chord (the signed distance of a convex set is convex), so the
 *   golden-section search finds it (Kiefer 1953, "Sequential minimax search
 *   for a maximum", Proc. AMS 4(3):502); the least over the levels is taken.
 *   A chord of no length is the point's own distance.
 *
 * @param steps The levels.
 * @returns The reader of the distance, metres, negative inside, from the
 *   chord's first place, (ahead of the origin, height), metres, and its last
 *   place.
 */
export function prepareCrutchHeldLegSweptDepth(
  steps: readonly ICrutchHeldLegStep[],
): (a: readonly [number, number], b: readonly [number, number]) => number {
  const levels: readonly ILevel[] = steps.map(
    (step: ICrutchHeldLegStep, k: number): ILevel => ({
      low: step.from,
      high: steps[k + 1]?.from ?? Infinity,
      height: step.height,
    }),
  );
  return (
    a: readonly [number, number],
    b: readonly [number, number],
  ): number => {
    let best: number = Infinity;
    for (const { low, high, height: top } of levels) {
      const sdf = (u: number): number => {
        const ahead: number = a[0] + u * (b[0] - a[0]);
        const height: number = a[1] + u * (b[1] - a[1]);
        const dz: number = Math.max(low - ahead, 0, ahead - high);
        const dy: number = Math.max(height - top, 0);
        return dz > 0 || dy > 0
          ? Math.hypot(dz, dy)
          : -Math.min(ahead - low, high - ahead, top - height);
      };
      let lo: number = 0;
      let hi: number = 1;
      if (a[0] !== b[0] || a[1] !== b[1])
        for (let i: number = 0; i < ITERATIONS; ++i) {
          const m1: number = hi - GOLDEN * (hi - lo);
          const m2: number = lo + GOLDEN * (hi - lo);
          if (sdf(m1) <= sdf(m2)) hi = m2;
          else lo = m1;
        }
      best = Math.min(best, sdf(0), sdf(1), sdf((lo + hi) / 2));
    }
    return best;
  };
}

/**
 * One level of the flight: where it begins, where the next begins and its
 * height.
 */
interface ILevel {
  low: number;
  high: number;
  height: number;
}

/**
 * The golden ratio's reciprocal, the section's share.
 */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

/**
 * The search's steps: each keeps 0.618 of the interval, so 80 bring the unit
 * chord's interval under double precision's resolution of it.
 */
const ITERATIONS: number = 80;
