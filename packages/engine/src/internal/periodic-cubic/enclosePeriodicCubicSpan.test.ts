import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { enclosePeriodicCubicSpan } from "./enclosePeriodicCubicSpan";

describe("enclosePeriodicCubicSpan", () => {
  test("returns a literal constant exactly", () => {
    assert.deepEqual(enclosePeriodicCubicSpan(2, 0, 0, 0, 6, [0, 1]), [2, 2]);
  });

  test("encloses a line tightly", () => {
    // 1 + 2t on [0, 1] spans [1, 3].
    const [low, high] = enclosePeriodicCubicSpan(1, 2, 0, 0, 6, [0, 1]);
    assert.ok(low <= 1 && low >= 1 - 1e-14, `${low}`);
    assert.ok(high >= 3 && high <= 3 + 1e-14, `${high}`);
  });

  test("encloses an interior extremum within the Bernstein hull", () => {
    // t - t^2 on [0, 1] peaks at 1/4; its Bernstein controls 0, 1/3, 1/3, 0 bound it by 1/3.
    const [low, high] = enclosePeriodicCubicSpan(0, 1, -1, 0, 6, [0, 1]);
    assert.ok(low <= 0 && low >= -1e-14, `${low}`);
    assert.ok(high >= 0.25 && high <= 1 / 3 + 1e-14, `${high}`);
  });

  test("refuses a nonpositive divisor", () => {
    assert.throws(
      () => enclosePeriodicCubicSpan(1, 0, 0, 0, 0, [0, 1]),
      /^Error: literal cubic divisor is not positive$/,
    );
  });
});
