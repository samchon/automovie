import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { compareDrawingPoints } from "./compareDrawingPoints";

void test("orders page points by x, then by y", (): void => {
  assert.ok(compareDrawingPoints({ x: 0, y: 5 }, { x: 1, y: 0 }) < 0);
  assert.ok(compareDrawingPoints({ x: 1, y: 2 }, { x: 1, y: 1 }) > 0);
  assert.equal(compareDrawingPoints({ x: 1, y: 1 }, { x: 1, y: 1 }), 0);
  // Signed zeros are the same page coordinate.
  assert.equal(compareDrawingPoints({ x: -0, y: 0 }, { x: 0, y: -0 }), 0);
});
