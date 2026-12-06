import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { turnAt } from "./turnAt";

const POLYGON = [
  { x: 0, y: 0 },
  { x: 2, y: 0 },
  { x: 2, y: 2 },
  { x: 1, y: 1 },
];

void test("signs the doubled corner area by the turn direction", (): void => {
  const ring: number[] = [0, 1, 2, 3];
  // (0,0) -> (2,0) -> (2,2) turns left: (2·2 − 0·2) = 4.
  assert.equal(turnAt(POLYGON, ring, 1), 4);
  // (2,0) -> (2,2) -> (1,1) also turns left: 0·1 − 2·(−1) = 2.
  assert.equal(turnAt(POLYGON, ring, 2), 2);
  // (2,2) -> (1,1) -> (0,0) is straight.
  assert.equal(turnAt(POLYGON, ring, 3), 0);
  // The reversed ring turns right at the same corner.
  assert.equal(turnAt(POLYGON, [3, 2, 1, 0], 2), -4);
});
