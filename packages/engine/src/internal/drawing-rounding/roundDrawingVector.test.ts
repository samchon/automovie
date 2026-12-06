import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { roundDrawingVector } from "./roundDrawingVector";

void test("rounds each world coordinate and clears negative zero", (): void => {
  const vector = roundDrawingVector({ x: 2.0000004, y: -0, z: -7.4999996 });
  assert.equal(vector.x, 2);
  assert.ok(Object.is(vector.y, 0));
  assert.equal(vector.z, -7.5);
});
