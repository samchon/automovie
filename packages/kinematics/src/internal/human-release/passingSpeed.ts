/**
 * The speed at which a hand goes through its release when its own swing decides it.
 *
 * The hand leaves rest, goes `distance` metres in `before` seconds, and stops
 * `follow` metres further on after another `after` seconds. The two cubics meet
 * with one velocity and one acceleration, the clamped spline of Drake a09e1934
 * `common/trajectories/piecewise_polynomial.cc:1031-1116`, test
 * `common/trajectories/test/piecewise_polynomial_generation_test.cc:444-460`.
 * With both ends at rest its one unknown is
 * `v = 3 (distance after / before + follow before / after) / (2 (before + after))`.
 * A hand with no stated `follow` slows evenly, which takes it `v after / 2`, and
 * the same condition gives `v = 6 distance after / (before (before + 4 after))`.
 */
export function passingSpeed(distance: number, before: number, after: number, follow: number | undefined): number {
  return follow === undefined
    ? 6 * distance * after / (before * (before + 4 * after))
    : 3 * (distance * after / before + follow * before / after) / (2 * (before + after));
}
