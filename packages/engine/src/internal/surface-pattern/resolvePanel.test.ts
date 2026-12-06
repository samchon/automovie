import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { resolvePanel } from "./resolvePanel";

void test("keeps the frame and derives the right-handed normal u x v", (): void => {
  const panel = resolvePanel({ u: 1, v: 2 }, {
    origin: { x: 0, y: 1, z: 0 }, u: { x: 1, y: 0, z: 0 }, v: { x: 0, y: 1, z: 0 },
  }, "face");
  assert.deepEqual(panel.anchor, { u: 1, v: 2 });
  assert.deepEqual(panel.origin, { x: 0, y: 1, z: 0 });
  assert.deepEqual(panel.normal, { x: 0, y: 0, z: 1 });
});

void test("refuses a non-unit axis and non-perpendicular axes", (): void => {
  assert.throws(() => resolvePanel({ u: 0, v: 0 }, {
    origin: { x: 0, y: 0, z: 0 }, u: { x: 2, y: 0, z: 0 }, v: { x: 0, y: 1, z: 0 },
  }, "face"), /face u must be a unit vector/);
  assert.throws(() => resolvePanel({ u: 0, v: 0 }, {
    origin: { x: 0, y: 0, z: 0 }, u: { x: 1, y: 0, z: 0 }, v: { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 },
  }, "face"), /face axes must be perpendicular/);
});
