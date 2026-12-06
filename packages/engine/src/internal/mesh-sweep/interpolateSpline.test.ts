import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { interpolateSpline } from "./interpolateSpline";

/**
 * The natural cubic spline through the knots, given its second derivatives
 * `m` solved by hand (zero at both ends).
 */
function natural(
  knots: number[],
  values: number[],
  m: number[],
): (x: number) => number {
  return (x: number): number => {
    let i: number = 0;
    while (i < knots.length - 2 && x > knots[i + 1]!) ++i;
    const a: number = knots[i]!;
    const b: number = knots[i + 1]!;
    const h: number = b - a;
    return (
      (m[i]! * (b - x) ** 3) / (6 * h) +
      (m[i + 1]! * (x - a) ** 3) / (6 * h) +
      (values[i]! / h - (m[i]! * h) / 6) * (b - x) +
      (values[i + 1]! / h - (m[i + 1]! * h) / 6) * (x - a)
    );
  };
}

describe("interpolateSpline", () => {
  test("equals the natural cubic spline where no segment overshoots and holds its ends", () => {
    const knots: number[] = [0, 1, 3, 4];
    const values: number[] = [0, 2, 1, 3];
    // 6 M1 + 2 M2 = -15 and 2 M1 + 6 M2 = 15 give M1 = -3.75, M2 = 3.75.
    const cubic = natural(knots, values, [0, -3.75, 3.75, 0]);
    const curve = interpolateSpline({ knots, values });
    for (let k: number = 0; k < 400; ++k) {
      const x: number = (4 * k) / 400 + 0.005;
      assert.ok(Math.abs(curve(x) - cubic(x)) <= 1e-12, `at ${x}`);
    }
    assert.deepEqual([curve(-1), curve(9)], [0, 3]);
  });

  test("tightens a step that overshoots as a cubic back near its knots' range", () => {
    const knots: number[] = [0, 1, 2, 3, 4];
    const values: number[] = [0, 0, 1, 1, 1];
    // Every interior sixteenth of a segment within 0.1 of its own knots' range.
    const inside = (f: (x: number) => number): boolean =>
      [0, 1, 2, 3].every((k: number): boolean =>
        Array.from({ length: 15 }, (_, j: number) => k + (j + 1) / 16).every((x: number): boolean => {
          const low: number = Math.min(values[k]!, values[k + 1]!) - 0.1 - 1e-12;
          const high: number = Math.max(values[k]!, values[k + 1]!) + 0.1 + 1e-12;
          return f(x) >= low && f(x) <= high;
        }),
      );
    // Unit spacing: M(i-1) + 4 M(i) + M(i+1) = 6 (1, -1, 0) gives
    // M1 = 57 / 28, M2 = -15 / 7 and M3 = 15 / 28.
    const cubic = natural(knots, values, [0, 57 / 28, -15 / 7, 15 / 28, 0]);
    assert.equal(inside(cubic), false);
    const tense = interpolateSpline({ knots, values });
    knots.forEach((x: number, i: number): void => assert.ok(Math.abs(tense(x) - values[i]!) <= 1e-12));
    assert.equal(inside(tense), true);
  });

  test("repeats a periodic spline, keeps one knot constant and draws two as a segment", () => {
    const wave = interpolateSpline({ knots: [0, 1, 2, 3], values: [0, 1, 0, -1], period: 4 });
    [0, 1, 0, -1].forEach((value: number, x: number): void => assert.ok(Math.abs(wave(x) - value) <= 1e-12));
    for (const x of [0.3, 1.7, 2.9]) {
      assert.ok(Math.abs(wave(x + 4) - wave(x)) <= 1e-12);
      assert.ok(Math.abs(wave(x - 8) - wave(x)) <= 1e-12);
    }
    const single = interpolateSpline({ knots: [2], values: [5] });
    assert.deepEqual([single(-3), single(9)], [5, 5]);
    assert.ok(Math.abs(interpolateSpline({ knots: [0, 2], values: [1, 3] })(0.5) - 1.5) <= 1e-12);
  });

  test("refuses no knot, a missing value, a repeated knot and a knot at the period", () => {
    for (const [props, message] of [
      [{ knots: [], values: [] }, /needs at least one knot/],
      [{ knots: [0, 1], values: [0] }, /needs one value per knot/],
      [{ knots: [0, 0], values: [0, 1] }, /knot 1 does not increase/],
      [{ knots: [0, 4], values: [0, 1], period: 4 }, /periodic knots must lie in \[0, period\)/],
    ] as const)
      assert.throws(() => interpolateSpline(props), message);
  });
});
