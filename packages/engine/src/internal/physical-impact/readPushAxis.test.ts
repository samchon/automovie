import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { readPushAxis } from "./readPushAxis";

describe("readPushAxis", () => {
  it("reads an absent or zero push as rest", () => {
    assert.deepEqual([readPushAxis(undefined), readPushAxis(0), readPushAxis(-3)], [null, null, -3]);
  });
});
