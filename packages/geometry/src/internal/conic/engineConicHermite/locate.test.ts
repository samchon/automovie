import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "./create";
import { locate } from "./locate";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

// A G2 end of the quarter a = 2, b = 3, shoulder 1/2 (weight 1, own curvature 1/9) at shared curvature 1/20.
function patchOf(): IAutoMovieConicHermite.IPatch {
  const made = create(2, 3, 0.5, 0.05);
  if (!made.success || made.value === null) throw new Error("fixture end was not prepared");
  return made.value;
}

test("locates rays on the end with their polar radius and position", (): void => {
  const patch = patchOf();
  const first = locate(patch, 0)!;
  assert.equal(first.position, "first");
  assert.deepEqual(first.radial, [2, 0, 2 - 0.05 * 4]);
  for (const share of [0.3, 0.7]) {
    const ray = locate(patch, share * patch.angle)!;
    assert.equal(ray.position, "interior");
    assert.ok(Math.abs(ray.radial[0] - Math.hypot(...ray.point)) < 1e-15);
    assert.ok(Math.abs(Math.atan2(ray.point[1], ray.point[0]) - share * patch.angle) < 1e-15);
  }
  assert.equal(locate(patch, -1), null);
});
