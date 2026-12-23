import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { supportStations } from "./supportStations";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

// f(x) = 3x - 3x^2 on [0, 1].
const outline: IAutoMovieViewOutline.IOutline = {
  knots: [
    { site: "a", station: 0, value: 0 },
    { site: "b", station: 1, value: 0 },
  ],
  domain: [0, 1],
  ends: {},
  parameter: undefined,
  spline: { xs: [0, 1], ys: [0, 0], curvatures: [-6, -6] },
};

describe("supportStations", () => {
  test("adds the stationary point of slope s + k f(s) to the domain ends", () => {
    // d/ds (k f) = 3 - 6s vanishes at 1/2; with slope 1, 4 - 6s at 2/3.
    assert.deepEqual(supportStations(outline, 0, 1, [0, 1]), {
      success: true,
      value: [0, 0.5, 1],
    });
    const tilted = supportStations(outline, 1, 1, [0, 1]);
    assert.ok(tilted.success);
    assert.equal(tilted.value.length, 3);
    assert.ok(Math.abs(tilted.value[1]! - 2 / 3) < 1e-12);
  });

  test("keeps only roots inside the subdomain", () => {
    assert.deepEqual(supportStations(outline, 0, 1, [0.6, 1]), {
      success: true,
      value: [0.6, 1],
    });
  });

  test("refuses an empty or foreign domain", () => {
    const reason: string =
      "affine source support needs coefficients and an increasing closed domain within its source knots";
    for (const domain of [[0.5, 0.5], [-1, 0.5]] as const) {
      const result: ReturnType<typeof supportStations> = supportStations(outline, 0, 1, domain);
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map((error) => [error.kind, error.severity, error.reason]), [
        ["surface", "error", reason],
      ]);
    }
  });
});
