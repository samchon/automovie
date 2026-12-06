import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { readPchipWidths } from "./readPchipWidths";

describe("readPchipWidths", () => {
  it("returns the gap after each coordinate", () => {
    assert.deepEqual(readPchipWidths([0, 1, 3]), [1, 2]);
    assert.deepEqual(readPchipWidths([-2, 0.5]), [2.5]);
  });

  it("refuses fewer than two coordinates", () => {
    assert.throws(() => readPchipWidths([1]), /At least two spline coordinates required/);
  });

  it("refuses a repeated or decreasing coordinate", () => {
    assert.throws(() => readPchipWidths([0, 0]), /Increasing spline coordinates required/);
    assert.throws(() => readPchipWidths([0, 2, 1]), /Increasing spline coordinates required/);
  });
});
