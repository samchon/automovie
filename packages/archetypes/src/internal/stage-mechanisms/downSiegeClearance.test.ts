import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { downSiegeClearance } from "./downSiegeClearance";

test("steps a nonzero value one binary64 place down and keeps zero a positive zero", (): void => {
  assert.equal(downSiegeClearance(1), 1 - 2 ** -53);
  assert.equal(downSiegeClearance(-1), -(1 + 2 ** -52));
  assert.equal(downSiegeClearance(Number.MIN_VALUE), 0);
  assert.ok(Object.is(downSiegeClearance(0), 0));
  assert.ok(Object.is(downSiegeClearance(-0), 0));
});
