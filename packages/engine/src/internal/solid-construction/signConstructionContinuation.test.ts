import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { signConstructionContinuation } from "./signConstructionContinuation";

describe("signConstructionContinuation", () => {
  test("keeps the direction across opposite ends and reverses it across like ends", () => {
    assert.equal(signConstructionContinuation("top", "bottom"), 1);
    assert.equal(signConstructionContinuation("bottom", "top"), 1);
    assert.equal(signConstructionContinuation("top", "top"), -1);
    assert.equal(signConstructionContinuation("bottom", "bottom"), -1);
  });
});
