import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { upSiegeClearance } from "./upSiegeClearance";

test("steps a nonzero value one binary64 place up and keeps zero a positive zero", (): void => {
  assert.equal(upSiegeClearance(1), 1 + 2 ** -52);
  assert.equal(upSiegeClearance(-1), -(1 - 2 ** -53));
  // IEEE 754 nextUp of the least negative subnormal is negative zero.
  assert.ok(Object.is(upSiegeClearance(-Number.MIN_VALUE), -0));
  assert.ok(Object.is(upSiegeClearance(0), 0));
  assert.ok(Object.is(upSiegeClearance(-0), 0));
});
