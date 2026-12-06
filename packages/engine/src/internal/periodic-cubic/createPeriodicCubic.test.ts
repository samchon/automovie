import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPeriodicCubic } from "./createPeriodicCubic";

describe("createPeriodicCubic", () => {
  test("reads a constant cycle as that constant with an exact range", () => {
    const cubic = createPeriodicCubic([2, 2, 2]);
    assert.equal(cubic.at(1.234), 2);
    assert.deepEqual(cubic.range(), [2, 2]);
  });

  test("interpolates the controls at the knots", () => {
    // Phase zero wraps exactly to t = 0; the other knots pass through
    // (psi + 2 pi) mod 2 pi, which may round their last bits.
    const cubic = createPeriodicCubic([0, 1, 0, -1]);
    assert.equal(cubic.at(0), 0);
    assert.ok(Math.abs(cubic.at(Math.PI / 2) - 1) <= 1e-12);
    assert.ok(Math.abs(cubic.at(Math.PI)) <= 1e-12);
    assert.ok(Math.abs(cubic.at((3 * Math.PI) / 2) + 1) <= 1e-12);
  });

  test("wraps phases periodically", () => {
    const cubic = createPeriodicCubic([0, 1, 0, -1]);
    assert.ok(Math.abs(cubic.at(-Math.PI / 2) + 1) <= 1e-12);
    assert.ok(Math.abs(cubic.at(2 * Math.PI + 1) - cubic.at(1)) <= 1e-12);
  });

  test("encloses every sampled value in its range", () => {
    const cubic = createPeriodicCubic([0, 1, 0, -1]);
    const [low, high] = cubic.range();
    assert.ok(low <= -1 && high >= 1);
    for (let k: number = 0; k < 256; k++) {
      const value: number = cubic.at((2 * Math.PI * k) / 256);
      assert.ok(low <= value && value <= high, `${k}: ${value}`);
    }
  });

  test("refuses a range for fewer than three controls", () => {
    assert.throws(
      () => createPeriodicCubic([1, 2]).range(),
      /^Error: periodic cubic range unavailable: needs at least three controls and curvatures$/,
    );
  });
});
