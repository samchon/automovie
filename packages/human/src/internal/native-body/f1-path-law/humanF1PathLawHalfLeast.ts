/**
 * The least half length of a turn whose sections stay apart on the concave side, mm.
 *
 * The engine's jointed turn of angle `theta` over the arclength `2 h` turns its tangent by `theta S(x)`, `S(x) = 10 x^3 - 15 x^4 +
 * 6 x^5` of the share `x` of that arclength (`AutoMovieEngineViewAxis.jointed`). The curvature is `theta S'(x) / (2 h)` and `S'` is greatest
 * at the middle, 15/8, so the greatest curvature is `15 theta / (16 h)`. A point at the distance `r` from the path on the side of the
 * centre of curvature moves along the path at the speed `1 - kappa r`; the sections cross where that reaches zero (the regular-offset
 * condition), so they stay apart while `h > (15 / 16) theta r`. The derivation is this package's (`docs/techniques/joint-logic.md`),
 * checked against the engine's path jets by the unit test.
 *
 * @evidence contracts/development/implementation.md#principled-implementation `(15 / 16) theta r` from the smoothstep's greatest slope and the offset curve's speed.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One product.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A negative angle or reach is refused.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure formula coordinates no shared work.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns one number.
 */
export function humanF1PathLawHalfLeast(angle: number, reach: number): number {
  if (angle < 0 || reach < 0) throw new Error("turn rule needs a nonnegative angle and reach");
  return (15 / 16) * angle * reach;
}
