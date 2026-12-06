import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePeriodicBSplineTurns } from "./preparePeriodicBSplineTurns";
import { transformPeriodicBSplineValues } from "./transformPeriodicBSplineValues";

describe("transformPeriodicBSplineValues", () => {
  it("transforms a unit impulse to a flat spectrum and a constant to its zero frequency", () => {
    const turns = preparePeriodicBSplineTurns(4);
    const [ir, ii] = transformPeriodicBSplineValues([1, 0, 0, 0], turns);
    assert.deepEqual([...ir], [1, 1, 1, 1]);
    assert.ok([...ii].every((v) => v === 0));
    const [cr] = transformPeriodicBSplineValues([2, 2, 2, 2], turns);
    assert.equal(cr[0], 8);
    assert.ok([...cr].slice(1).every((v) => Math.abs(v) <= 1e-15));
  });

  it("puts a cosine wave of one cycle at frequencies 1 and N-1 with half its energy each", () => {
    const n: number = 8;
    const values: number[] = Array.from({ length: n }, (_, k) => Math.cos((2 * Math.PI * k) / n));
    const [real, imaginary] = transformPeriodicBSplineValues(values, preparePeriodicBSplineTurns(n));
    for (let q: number = 0; q < n; q++) {
      const expected: number = q === 1 || q === n - 1 ? n / 2 : 0;
      assert.ok(Math.abs(real[q]! - expected) <= 1e-12, `real ${q}`);
      assert.ok(Math.abs(imaginary[q]!) <= 1e-12, `imaginary ${q}`);
    }
  });
});
