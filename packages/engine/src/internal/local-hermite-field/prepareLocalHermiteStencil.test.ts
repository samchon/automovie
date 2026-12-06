import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLocalHermiteStencil } from "./prepareLocalHermiteStencil";

describe("prepareLocalHermiteStencil", () => {
  test("uses the common secant for exactly two stations", () => {
    assert.deepEqual(prepareLocalHermiteStencil([4], 2, 0), [{ interval: 0, factor: 1 }]);
    assert.deepEqual(prepareLocalHermiteStencil([4], 2, 1), [{ interval: 0, factor: 1 }]);
  });

  test("weights uniform secants by the three-point quadratic stencil", () => {
    // Interior: (m0 + m1) / 2. Ends: (3 m0 - m1) / 2 and (3 m1 - m0) / 2.
    assert.deepEqual(prepareLocalHermiteStencil([1, 1], 3, 0), [
      { interval: 0, factor: 1.5 },
      { interval: 1, factor: -0.5 },
    ]);
    assert.deepEqual(prepareLocalHermiteStencil([1, 1], 3, 1), [
      { interval: 0, factor: 0.5 },
      { interval: 1, factor: 0.5 },
    ]);
    assert.deepEqual(prepareLocalHermiteStencil([1, 1], 3, 2), [
      { interval: 1, factor: 1.5 },
      { interval: 0, factor: -0.5 },
    ]);
  });

  test("weights nonuniform interior secants by the opposite width", () => {
    // h = (1, 2): d = (2 m0 + 1 m1) / 3.
    const [left, right] = prepareLocalHermiteStencil([1, 2], 3, 1);
    assert.equal(left!.interval, 0);
    assert.ok(Math.abs(left!.factor - 2 / 3) <= 2 * Number.EPSILON, `${left!.factor}`);
    assert.equal(right!.interval, 1);
    assert.ok(Math.abs(right!.factor - 1 / 3) <= 2 * Number.EPSILON, `${right!.factor}`);
  });

  test("forms the shares without overflowing the width sum", () => {
    assert.deepEqual(prepareLocalHermiteStencil([Number.MAX_VALUE, Number.MAX_VALUE], 3, 1), [
      { interval: 0, factor: 0.5 },
      { interval: 1, factor: 0.5 },
    ]);
  });
});
