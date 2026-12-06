import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ellipsePerimeterRamanujan1 } from "./ellipsePerimeterRamanujan1";

describe("ellipsePerimeterRamanujan1", () => {
  test("gives a circle's circumference and the degenerate ellipse's four semi-axes", () => {
    // a = b = r: pi (6r - sqrt(16 r^2)) = 2 pi r.
    assert.ok(Math.abs(ellipsePerimeterRamanujan1(2, 2) - 4 * Math.PI) <= 4 * Math.PI * 2 ** -52);
    // b = 0: pi (3a - sqrt(3 a^2)) = pi a (3 - sqrt 3); the exact flat ellipse is 4a.
    assert.ok(Math.abs(ellipsePerimeterRamanujan1(1, 0) - Math.PI * (3 - Math.sqrt(3))) <= 1e-15);
    assert.equal(ellipsePerimeterRamanujan1(0, 0), 0);
  });

  test("matches the published value for the 2:1 ellipse and is symmetric in its semi-axes", () => {
    // pi (9 - sqrt(35)) = 9.688421097671288...; the exact perimeter is 9.688448220547675.
    const value: number = ellipsePerimeterRamanujan1(2, 1);
    assert.ok(Math.abs(value - Math.PI * (9 - Math.sqrt(35))) <= 1e-14);
    assert.equal(ellipsePerimeterRamanujan1(1, 2), value);
  });

  test("scales with its semi-axes where the direct product leaves the normal range", () => {
    const tiny: number = 2 ** -540;
    // (3a + b)(a + 3b) underflows below 2^-1022, so the scaled form answers.
    const expected: number = tiny * ellipsePerimeterRamanujan1(1, 0.5);
    assert.ok(Math.abs(ellipsePerimeterRamanujan1(tiny, tiny / 2) - expected) <= expected * 2 ** -50);
    const huge: number = 2 ** 520;
    assert.ok(Math.abs(ellipsePerimeterRamanujan1(huge, huge) - 2 * Math.PI * huge) <= 2 * Math.PI * huge * 2 ** -50);
  });

  test("refuses a negative semi-axis and a perimeter beyond binary64", () => {
    assert.throws(() => ellipsePerimeterRamanujan1(-1, 1), /nonnegative/);
    assert.throws(() => ellipsePerimeterRamanujan1(Number.MAX_VALUE, Number.MAX_VALUE), /binary64/);
  });
});
