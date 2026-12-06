import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { intersectPlanes } from "./intersectPlanes";

const plane = (x: number, y: number, z: number, offset: number) => ({ normal: { x, y, z }, offset });

void test("finds the one corner three planes share", (): void => {
  assert.deepEqual(intersectPlanes(plane(1, 0, 0, 1), plane(0, 1, 0, 2), plane(0, 0, 1, 3)), { x: 1, y: 2, z: 3 });
});

void test("returns null where two of the planes are parallel", (): void => {
  assert.equal(intersectPlanes(plane(1, 0, 0, 1), plane(-1, 0, 0, 0), plane(0, 0, 1, 3)), null);
});
