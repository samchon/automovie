import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { unitAxis } from "./unitAxis";

void test("returns a unit axis unchanged and refuses one off unit length by more than 1e-6", (): void => {
  const axis = { x: 0, y: 0.6, z: 0.8 };
  assert.strictEqual(unitAxis(axis, "frame u"), axis);
  assert.throws(() => unitAxis({ x: 0, y: 0, z: 1.00001 }, "frame u"), /frame u must be a unit vector/);
});
