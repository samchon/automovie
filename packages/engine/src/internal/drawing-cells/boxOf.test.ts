import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { boxOf } from "./boxOf";

void test("bounds points per axis", (): void => {
  assert.deepEqual(
    boxOf([
      { x: 1, y: 5, z: -2 },
      { x: 3, y: 1, z: 4 },
      { x: 2, y: 3, z: 0 },
    ]),
    { min: { x: 1, y: 1, z: -2 }, max: { x: 3, y: 5, z: 4 } },
  );
});
