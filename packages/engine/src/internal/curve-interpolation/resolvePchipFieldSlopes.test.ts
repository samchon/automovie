import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolvePchipFieldSlopes } from "./resolvePchipFieldSlopes";

describe("resolvePchipFieldSlopes", () => {
  test("resolves each node component independently", () => {
    // Node (s, 2 s, 0) at station s: slopes 1, 2 and a flat 0.
    assert.deepEqual(
      resolvePchipFieldSlopes([0, 1, 2], [[[0, 0, 0]], [[1, 2, 0]], [[2, 4, 0]]]),
      [[[1, 2, 0]], [[1, 2, 0]], [[1, 2, 0]]],
    );
  });

  test("refuses mismatched rows and non-vector nodes", () => {
    assert.throws(() => resolvePchipFieldSlopes([0, 1], [[[0, 0, 0]]]), /^Error: Matching spline field rows required$/);
    assert.throws(
      () => resolvePchipFieldSlopes([0, 1], [[[0, 0, 0]], [[0, 0, 0], [1, 1, 1]]]),
      /^Error: Matching spline field rows required$/,
    );
    assert.throws(
      () => resolvePchipFieldSlopes([0, 1], [[[0, 0]], [[1, 1]]]),
      /^Error: Three-component spline nodes required$/,
    );
  });
});
