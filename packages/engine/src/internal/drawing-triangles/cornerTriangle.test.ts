import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { cornerTriangle } from "./cornerTriangle";

const POLYGON = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

void test("takes a ring corner with its neighbours, wrapping at both ends", (): void => {
  const ring: number[] = [3, 0, 2];
  assert.deepEqual(cornerTriangle(POLYGON, ring, 0), [POLYGON[2], POLYGON[3], POLYGON[0]]);
  assert.deepEqual(cornerTriangle(POLYGON, ring, 2), [POLYGON[0], POLYGON[2], POLYGON[3]]);
});
