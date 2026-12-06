import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cubicHermiteValue } from "./cubicHermiteValue";

describe("cubicHermiteValue", () => {
  test("reproduces s^3 between keys two seconds apart", () => {
    // f(0) = 0, f'(0) = 0, f(2) = 8, f'(2) = 12; f(1) = 1 at u = 1/2.
    assert.equal(cubicHermiteValue(0, 0, 8, 12, 2, 0.5), 1);
  });

  test("scales the per-second tangents by the span", () => {
    // The line 1 + 2s over one second at s = 1/4.
    assert.equal(cubicHermiteValue(1, 2, 3, 2, 1, 0.25), 1.5);
  });

  test("returns the keys at the segment ends", () => {
    assert.equal(cubicHermiteValue(5, 100, -7, -100, 3, 0), 5);
    assert.equal(cubicHermiteValue(5, 100, -7, -100, 3, 1), -7);
  });
});
