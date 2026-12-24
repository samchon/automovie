import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "./create";
import { radius } from "./radius";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

// A G2 end of the quarter a = 2, b = 3, shoulder 1/2 (weight 1, own curvature 1/9) at shared curvature 1/20.
function patchOf(): IAutoMovieConicHermite.IPatch {
  const made = create(2, 3, 0.5, 0.05);
  if (!made.success || made.value === null) throw new Error("fixture end was not prepared");
  return made.value;
}

test("reads r'' = r - kappa r^2 at the first end and throws outside", (): void => {
  const patch = patchOf();
  assert.deepEqual(radius(patch, 0), [2, 0, 2 - 0.05 * 2 * 2]);
  assert.throws((): unknown => radius(patch, -1), /has no admitted ray at angle -1/);
});
