import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "./create";
import { point } from "./point";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

// A G2 end of the quarter a = 2, b = 3, shoulder 1/2 (weight 1, own curvature 1/9) at shared curvature 1/20.
function patchOf(): IAutoMovieConicHermite.IPatch {
  const made = create(2, 3, 0.5, 0.05);
  if (!made.success || made.value === null) throw new Error("fixture end was not prepared");
  return made.value;
}

test("reads the cubic point on an admitted ray and null outside", (): void => {
  const patch = patchOf();
  assert.deepEqual(point(patch, 0), [2, 0]);
  const p = point(patch, patch.angle / 2)!;
  assert.ok(Math.abs(Math.atan2(p[1], p[0]) - patch.angle / 2) < 1e-15);
  assert.equal(point(patch, patch.angle * 2), null);
});
