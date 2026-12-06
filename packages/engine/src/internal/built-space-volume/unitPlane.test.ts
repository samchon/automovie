import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { unitPlane } from "./unitPlane";

void test("scales a plane's normal and offset by the normal's length", (): void => {
  assert.deepEqual(unitPlane({ normal: { x: 0, y: 0, z: 2 }, offset: 4 }), {
    normal: { x: 0, y: 0, z: 1 },
    offset: 2,
  });
});

void test("refuses a normal within the observation slack of zero", (): void => {
  assert.equal(unitPlane({ normal: { x: 0, y: 0, z: 1e-7 }, offset: 1 }), null);
});
