import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { compileNormalizedPhases64 } from "./compileNormalizedPhases64";

describe("compileNormalizedPhases64", () => {
  test("accumulates the knots and pins the last to exactly one", () => {
    assert.deepEqual(compileNormalizedPhases64([0.25, 0.75], 2), [0, 0.25, 1]);
    // 0.1 summed ten times is 0.9999999999999999, which the last knot absorbs.
    const tenths = compileNormalizedPhases64(new Array(10).fill(0.1), 10);
    assert.equal(tenths.length, 11);
    assert.equal(tenths[10], 1);
  });

  test("refuses a count mismatch", () => {
    assert.throws(() => compileNormalizedPhases64([1], 2), /match the polynomial spans/);
    assert.throws(() => compileNormalizedPhases64([], 0), /match the polynomial spans/);
  });

  test("refuses a width that does not advance", () => {
    assert.throws(() => compileNormalizedPhases64([1, 0], 2), /resolvable positive partition/);
    assert.throws(() => compileNormalizedPhases64([1, 2 ** -60], 2), /resolvable positive partition/);
  });

  test("refuses widths that miss one turn", () => {
    assert.throws(() => compileNormalizedPhases64([0.5, 0.25], 2), /one normalized turn/);
  });
});
