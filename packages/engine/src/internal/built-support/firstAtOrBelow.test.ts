import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { ICandidateSolid } from "./ICandidateSolid";
import { firstAtOrBelow } from "./firstAtOrBelow";

const DESCENDING = [5, 4, 3, 3, 1].map(
  (top: number) => ({ solid: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: top, z: 1 } } }) as unknown as ICandidateSolid,
);

void test("finds the first candidate whose top is at or below the ceiling", (): void => {
  assert.equal(firstAtOrBelow(DESCENDING, 3), 2);
  assert.equal(firstAtOrBelow(DESCENDING, 3.5), 2);
  assert.equal(firstAtOrBelow(DESCENDING, 10), 0);
  assert.equal(firstAtOrBelow(DESCENDING, 0), 5);
  assert.equal(firstAtOrBelow([], 0), 0);
});
