import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { scoreCorner } from "./scoreCorner";

void test("refuses a reflex or straight corner, blocks a covered one and scores the rest by turn", (): void => {
  assert.equal(scoreCorner(-0.5, 0), -1);
  assert.equal(scoreCorner(0, 0), -1);
  assert.equal(scoreCorner(0.5, 1), 0);
  assert.equal(scoreCorner(0.5, 0), 0.5);
});
