import { assert, test } from "../../../../../../test/src/support/unit";

import { dot } from "./dot";
import { sub } from "./sub";

void test("reads three spatial coordinates without mutating the authored leg records", () => {
  const upper = Object.freeze([3, -2, 4, 900]);
  const lower = Object.freeze([-5, 1, 2, -500]);
  assert.deepEqual(sub(upper, lower), [8, -3, 2]);
  assert.deepEqual(sub(lower, upper), [-8, 3, -2]);
  assert.equal(dot(upper, lower), -9);
  assert.deepEqual(upper, [3, -2, 4, 900]);
  assert.deepEqual(lower, [-5, 1, 2, -500]);
});
