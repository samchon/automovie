import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { basis } from "./basis";

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, index: number): void =>
    assert.ok(Math.abs(value - expected[index]!) <= 1e-15, `${index}: ${value}`),
  );
}

describe("basis", () => {
  test("reads the uniform cubic B-spline weights and slopes at a knot", () => {
    const [i, w, d] = basis(0, 7);
    assert.equal(i, 0);
    close(w, [1 / 6, 2 / 3, 1 / 6, 0]);
    close(d, [-1 / 2, 0, 1 / 2, 0]);
  });

  test("partitions unity, and its slopes sum to zero, inside a span", () => {
    for (const x of [0.25, 1.5, 2.75]) {
      const [, w, d] = basis(x, 7);
      assert.ok(Math.abs(w.reduce((a: number, b: number): number => a + b, 0) - 1) <= 1e-15);
      assert.ok(Math.abs(d.reduce((a: number, b: number): number => a + b, 0)) <= 1e-15);
    }
  });

  test("holds the last span at the end of the net", () => {
    // Four controls leave one span; its end reads the mirrored knot weights.
    const [i, w] = basis(1, 4);
    assert.equal(i, 0);
    close(w, [0, 1 / 6, 2 / 3, 1 / 6]);
    assert.equal(basis(3.5, 6)[0], 2);
  });
});
