import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solveGirthRingSystem } from "./solveGirthRingSystem";

describe("solveGirthRingSystem", () => {
  test("solves a dense system and leaves its inputs intact", () => {
    // x = (1, -2, 3): 2 - 2 + 3 = 3, 1 + 6 - 3 = 4, 4 - 2 + 6 = 8.
    const a: Float64Array = Float64Array.from([2, 1, 1, 1, -3, -1, 4, 1, 2]);
    const b: Float64Array = Float64Array.from([3, 4, 8]);
    const x: Float64Array = new Float64Array(3);
    solveGirthRingSystem(a, b, x, 3);
    for (const [i, expected] of [1, -2, 3].entries())
      assert.ok(Math.abs(x[i]! - expected) <= 1e-12, `${x[i]}`);
    assert.deepEqual([...a], [2, 1, 1, 1, -3, -1, 4, 1, 2]);
    assert.deepEqual([...b], [3, 4, 8]);
  });

  test("pivots past a zero leading entry", () => {
    // [[0, 1], [1, 0]] swaps the unknowns.
    const x: Float64Array = new Float64Array(2);
    solveGirthRingSystem(
      Float64Array.from([0, 1, 1, 0]),
      Float64Array.from([5, 7]),
      x,
      2,
    );
    assert.deepEqual([...x], [7, 5]);
  });

  test("refuses dependent rings", () => {
    assert.throws(
      () =>
        solveGirthRingSystem(
          Float64Array.from([1, 2, 2, 4]),
          Float64Array.from([1, 2]),
          new Float64Array(2),
          2,
        ),
      /^Error: girth rings are not independent$/,
    );
  });
});
