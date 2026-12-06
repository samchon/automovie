import type { AutoMovieHumanNativeScaleCentre } from "../../../generation/AutoMovieHumanNativeScaleCentre";

type IJet = AutoMovieHumanNativeScaleCentre.IJet;

/**
 * The jet of `c + a (f - c)` from the jets of the ratio `a`, the coordinate `f` and the centre `c` at one station.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The product rule on `a (f - c)` plus `c`, to second order.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Three closed-form lines.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A unit ratio with no slope returns the coordinate's own jet, so an unchanged person reads the stored numbers bit for bit; no finite difference.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant arithmetic.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure formula coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one triple or the given one.
 */
export function humanNativeScaleCentreApply(a: IJet, f: IJet, c: IJet): IJet {
  if (a[0] === 1 && a[1] === 0 && a[2] === 0) return f;
  const d: IJet = [f[0] - c[0], f[1] - c[1], f[2] - c[2]];
  return [
    c[0] + a[0] * d[0],
    c[1] + a[1] * d[0] + a[0] * d[1],
    c[2] + a[2] * d[0] + 2 * a[1] * d[1] + a[0] * d[2],
  ];
}
