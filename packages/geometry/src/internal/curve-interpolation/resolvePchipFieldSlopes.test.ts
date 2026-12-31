import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  test("refuses a secant that binary64 cannot hold", () => {
    assert.throws(
      () => resolvePchipFieldSlopes([-1, 0, 1e-310], [[[0, 0, 0]], [[0, 0, 0]], [[0, 0, 1]]]),
      /^Error: Spline secants must be finite$/,
    );
  });
});
