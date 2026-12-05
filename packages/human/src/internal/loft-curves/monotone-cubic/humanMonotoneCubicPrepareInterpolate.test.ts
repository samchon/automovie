import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanMonotoneCubicPrepareInterpolate } from "./humanMonotoneCubicPrepareInterpolate";

describe("humanMonotoneCubicPrepareInterpolate", () => {
  test("passes through its knots in any order and holds the end values outside them", () => {
    const f: (x: number) => number = humanMonotoneCubicPrepareInterpolate([
      [2, 5],
      [0, 1],
      [1, 4],
      [3, 4.5],
    ]);
    for (const [x, y] of [
      [0, 1],
      [1, 4],
      [2, 5],
      [3, 4.5],
    ] as const)
      assert.equal(f(x), y);
    assert.equal(f(-10), 1);
    assert.equal(f(10), 4.5);
  });

  test("uses flat ends and the harmonic mean of neighbouring secants inside", () => {
    // Knots on y = x: the inner slope is 1 and the end slopes 0, so on [0, 1] y = 2u^2 - u^3.
    const f: (x: number) => number = humanMonotoneCubicPrepareInterpolate([
      [0, 0],
      [1, 1],
      [2, 2],
    ]);
    assert.ok(Math.abs(f(0.5) - 0.375) < 1e-15);
    assert.ok(Math.abs(f(1.5) - 1.625) < 1e-15);
  });

  test("never overshoots monotone data and flattens a local extremum", () => {
    const f: (x: number) => number = humanMonotoneCubicPrepareInterpolate([
      [0, 0],
      [1, 0.1],
      [1.2, 3],
      [4, 3.2],
      [5, 10],
    ]);
    let previous: number = f(0);
    for (let x: number = 0; x <= 5; x += 1 / 64) {
      const y: number = f(x);
      assert.ok(y >= previous - 1e-15);
      previous = y;
    }
    const peak: (x: number) => number = humanMonotoneCubicPrepareInterpolate([
      [0, 0],
      [1, 2],
      [2, 0],
    ]);
    for (const x of [0.9, 0.99, 1.01, 1.1]) assert.ok(peak(x) <= 2);
  });

  test("merges a knot within the merge distance into its predecessor and reads one knot as a constant", () => {
    const merged: (x: number) => number = humanMonotoneCubicPrepareInterpolate(
      [
        [0, 0],
        [0.05, 9],
        [1, 1],
      ],
      0.1,
    );
    assert.equal(merged(1), 1);
    assert.ok(merged(0.05) < 1);
    const constant: (x: number) => number = humanMonotoneCubicPrepareInterpolate([[3, 7]]);
    assert.deepEqual([constant(-1), constant(3), constant(8)], [7, 7, 7]);
  });
});
