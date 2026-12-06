import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePchipSplinePowers } from "./preparePchipSplinePowers";

describe("preparePchipSplinePowers", () => {
  test("resolves a line from its seeded slopes", () => {
    // Slopes (1, 1) on y = x: powers [0, 0, 1, 0].
    assert.deepEqual(preparePchipSplinePowers([0, 1], [0, 1]), [[0, 0, 1, 0]]);
  });

  test("uses supplied derivatives", () => {
    // Zero end slopes over a unit rise: -2 s^3 + 3 s^2.
    assert.deepEqual(preparePchipSplinePowers([0, 1], [0, 1], [0, 0]), [[-2, 3, 0, 0]]);
  });

  test("refuses mismatched values and derivatives", () => {
    assert.throws(() => preparePchipSplinePowers([0, 1], [0]), /^Error: Matching spline values required$/);
    assert.throws(() => preparePchipSplinePowers([0, 1], [0, 1], [0]), /^Error: Matching spline derivatives required$/);
  });
});
