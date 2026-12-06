import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { across } from "./across";

void test("crosses the up axis with a non-vertical first leg", (): void => {
  assert.deepEqual(across([{ x: 0, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }]), { x: 0, y: 0, z: -1 });
});

void test("crosses the x axis with a near-vertical first leg", (): void => {
  assert.deepEqual(across([{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }]), { x: 0, y: 0, z: 1 });
});
