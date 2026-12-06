import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { faceBasis } from "./faceBasis";

void test("builds a right-handed in-face basis from the x seed for a non-x normal", (): void => {
  const { right, up } = faceBasis({ x: 0, y: 0, z: 1 });
  assert.ok(right.x === 0 && right.y === -1 && right.z === 0);
  assert.ok(up.x === 1 && up.y === 0 && up.z === 0);
});

void test("switches to the y seed for a near-x normal", (): void => {
  const { right, up } = faceBasis({ x: 1, y: 0, z: 0 });
  assert.ok(right.x === 0 && right.y === 0 && right.z === -1);
  assert.ok(up.x === 0 && up.y === 1 && up.z === 0);
});
