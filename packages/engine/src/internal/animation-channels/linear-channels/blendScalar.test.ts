import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { blendScalar } from "./blendScalar";

describe("blendScalar", () => {
  test("moves from start toward end by t", () => {
    assert.equal(blendScalar(2, 6, 0), 2);
    assert.equal(blendScalar(2, 6, 0.25), 3);
    assert.equal(blendScalar(2, 6, 1), 6);
  });

  test("stays finite between ends whose difference overflows", () => {
    // MAX - (-MAX) overflows; the weighted form keeps the midpoint at zero.
    assert.equal(blendScalar(-Number.MAX_VALUE, Number.MAX_VALUE, 0.5), 0);
  });
});
