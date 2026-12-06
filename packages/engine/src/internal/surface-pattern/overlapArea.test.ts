import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { overlapArea } from "./overlapArea";

void test("returns the shared area of two convex outlines", (): void => {
  const square = [{ u: 0, v: 0 }, { u: 2, v: 0 }, { u: 2, v: 2 }, { u: 0, v: 2 }];
  const shifted = [{ u: 1, v: 1 }, { u: 3, v: 1 }, { u: 3, v: 3 }, { u: 1, v: 3 }];
  assert.ok(Math.abs(overlapArea(square, shifted) - 1) < 1e-12);
  const apart = [{ u: 5, v: 5 }, { u: 6, v: 5 }, { u: 6, v: 6 }, { u: 5, v: 6 }];
  assert.equal(overlapArea(square, apart), 0);
});
