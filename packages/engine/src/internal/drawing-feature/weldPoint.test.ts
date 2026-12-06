import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { weldPoint } from "./weldPoint";

void test("keys a point by its coordinates on the drawing grid", (): void => {
  const point = { x: 1.0000004, y: -0, z: -2.5 };
  const welded = weldPoint(point);
  assert.equal(welded.point, point);
  assert.deepEqual([welded.x, welded.y, welded.z], [1, 0, -2.5]);
  assert.equal(welded.key, "1,0,-2.5");
  assert.equal(weldPoint({ x: 0.9999996, y: 1e-8, z: -2.5000001 }).key, welded.key);
});
