import {
  AutoMovieCoreMath,
  type AutoMovieCorePhysicsGjkTypes,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Certify motion along the cast's chords by conservative advancement
 * (Mirtich 1996, ch. 3). Each cast stores one rigid solid's vertices in
 * frame order. Its constant radius contributes no relative travel.
 * The largest vertex displacement bounds every convex combination.
 * A positive clearance for a cast holds through its final pose. Start
 * at that pose and append only the next, as yet uncertified chord.
 */
export function prepareHumanArmSweepBound(
  along: readonly number[],
  hull: readonly AutoMovieCorePhysicsGjkTypes.ISolid[],
): ((step: number, prior?: number) => number) | undefined {
  const count: number = along.length;
  for (let i: number = 0; i + 1 < count; ++i) {
    const duration: number = along[i + 1]! - along[i]!;
    if (duration <= 0 || duration >= Number.MAX_VALUE) return undefined;
  }
  const distances: (number | undefined)[] = new Array(count - 1);
  // The sweep advances one frame at a time. Enclose the same integral
  // as MotionBound without preparing exact prefixes for arbitrary times.
  // Widen the subtracted duration, the product and every positive sum
  // toward +infinity. A rounding tie must never skip contact.
  function upper(value: number): number {
    if (value === 0) return 0;
    return value < Number.MAX_VALUE
      ? AutoMovieCoreMath.adjacentFloat64(value, true)
      : Infinity;
  }
  // An obstacle may first clear the arm late in the interval. Other
  // fixed obstacles can still reuse any chord already measured here.
  function measure(i: number): number {
    let largestSquare: number = 0;
    let tiny: number = 0;
    for (const solid of hull) {
      const points: readonly IAutoMovieVector3[] = solid.points;
      const width: number = points.length / count;
      const end: number = (i + 1) * width;
      for (let j: number = i * width; j < end; ++j) {
        const from: IAutoMovieVector3 = points[j]!;
        const to: IAutoMovieVector3 = points[j + width]!;
        const x: number = to.x - from.x;
        const y: number = to.y - from.y;
        const z: number = to.z - from.z;
        const square: number = x * x + y * y + z * z;
        largestSquare = Math.max(largestSquare, square);
        // Even a nonzero displacement may square to zero. Twice its
        // largest component bounds the norm (sqrt(3) < 2).
        if (square < 2 ** -1000)
          tiny = Math.max(tiny, Math.abs(x), Math.abs(y), Math.abs(z));
      }
    }
    // Each squared component carries two subtraction errors and a product
    // error. Two nonnegative additions give five rounding factors before
    // the root. Four epsilons (eight unit roundoffs) also cover the
    // square root and the final multiplication.
    const distance: number = Math.max(
      Math.sqrt(largestSquare) * (1 + 4 * Number.EPSILON),
      2 * tiny,
    );
    const duration: number = along[i + 1]! - along[i]!;
    const speed: number = distance / duration;
    return upper(Math.max(distance, speed * upper(duration)));
  }
  return (step: number, prior: number = 0): number => {
    const distance: number = distances[step] ??= measure(step);
    return prior === 0 ? distance : upper(prior + distance);
  };
}
