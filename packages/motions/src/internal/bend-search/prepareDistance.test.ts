import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareDistance } from "./prepareDistance";

test("measures the circular distance from the neutral to the nearer of the interval and its alternate", () => {
  // The interval [10, 30] is 10 degrees from 0; its alternates sit at [150, 170] and [190, 210].
  assert.equal(prepareDistance(0, undefined)([10, 30], false), 10);
  assert.equal(prepareDistance(0, undefined)([10, 30], true), 10);
  assert.equal(prepareDistance(175, undefined)([10, 30], true), 5);
  assert.equal(prepareDistance(175, undefined)([10, 30], false), 15);
  assert.equal(prepareDistance(20, undefined)([10, 30], false), 0);
});

test("lifts the rig interval through the axis frame first", () => {
  assert.equal(prepareDistance(-20, { sign: -1, neutral: 0 } as never)([10, 30], false), 0);
  assert.equal(prepareDistance(20, { sign: -1, neutral: 0 } as never)([10, 30], false), 30);
});
