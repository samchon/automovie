import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { applyMatrix } from "./applyMatrix";

void test("rotates a point by the column-major basis, then translates it", (): void => {
  const quarterTurnZ: number[] = [0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 5, 0, 0, 1];
  assert.deepEqual(applyMatrix(quarterTurnZ, { x: 1, y: 0, z: 0 }), { x: 5, y: 1, z: 0 });
  assert.deepEqual(
    applyMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1], { x: 1, y: 1, z: 1 }),
    { x: 2, y: 3, z: 4 },
  );
});
