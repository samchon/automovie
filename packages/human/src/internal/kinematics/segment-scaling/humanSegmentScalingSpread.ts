import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * A local vector scaled along the unit `a` by `along` and along the unit `b`, square to `a`, by `across`; the third direction kept.
 * Equal ratios of one return the vector itself.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The limb law's `scaleIn`: `p + (along - 1)(p.a)a + (across - 1)(p.b)b`.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One closed-form map.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nonpositive ratios and axes that are not unit and square are refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work per vector.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains two axes and two ratios.
 */
export function humanSegmentScalingSpread(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple, along: number, across: number): (p: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  if (along <= 0 || across <= 0)
    throw new Error("segment scaling ratios must be positive");
  if (Math.abs(AutoMovieEngineSolidVector.dot(a, a) - 1) > 1e-9 || Math.abs(AutoMovieEngineSolidVector.dot(b, b) - 1) > 1e-9 || Math.abs(AutoMovieEngineSolidVector.dot(a, b)) > 1e-9)
    throw new Error("segment scaling axes must be unit and square");
  return (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    if (along === 1 && across === 1) return p;
    const [pa, pb]: number[] = [
      AutoMovieEngineSolidVector.dot(p, a),
      AutoMovieEngineSolidVector.dot(p, b),
    ];
    return [0, 1, 2].map(
      (c: number): number => p[c]! + (along - 1) * pa! * a[c]! + (across - 1) * pb! * b[c]!,
    ) as AutoMovieVector3Tuple;
  };
}
