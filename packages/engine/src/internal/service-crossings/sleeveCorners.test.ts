import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { sleeveCorners } from "./sleeveCorners";

void test("squares a sleeve of a radius about its face-local centre, counterclockwise", (): void => {
  assert.deepEqual(sleeveCorners({ x: 1, y: 2 }, 0.25), [
    { x: 0.75, y: 1.75 },
    { x: 1.25, y: 1.75 },
    { x: 1.25, y: 2.25 },
    { x: 0.75, y: 2.25 },
  ]);
});
