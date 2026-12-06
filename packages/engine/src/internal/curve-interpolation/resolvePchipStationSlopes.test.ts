import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvePchipStationSlopes } from "./resolvePchipStationSlopes";

describe("resolvePchipStationSlopes", () => {
  test("resolves the slopes of a sampled line", () => {
    assert.deepEqual(resolvePchipStationSlopes([0, 1, 2], [0, 1, 2]), [1, 1, 1]);
  });

  test("refuses mismatched values and unordered stations", () => {
    assert.throws(() => resolvePchipStationSlopes([0, 1], [0]), /^Error: Matching spline values required$/);
    assert.throws(() => resolvePchipStationSlopes([0, 0], [0, 1]), /Increasing spline coordinates required/);
  });
});
