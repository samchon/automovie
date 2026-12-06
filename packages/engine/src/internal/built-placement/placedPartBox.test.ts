import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { placedPartBox } from "./placedPartBox";

void test("bounds packed positions moved by a column-major matrix", (): void => {
  const quarterTurnZ: number[] = [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 10, 0, 0, 1];
  assert.deepEqual(placedPartBox([1, 0, 0, 0, 2, 3], quarterTurnZ), {
    min: { x: 8, y: 0, z: 0 },
    max: { x: 10, y: 1, z: 3 },
  });
});

void test("ignores a trailing partial triple", (): void => {
  const identity: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  assert.deepEqual(placedPartBox([1, 2, 3, 9], identity), {
    min: { x: 1, y: 2, z: 3 },
    max: { x: 1, y: 2, z: 3 },
  });
});
