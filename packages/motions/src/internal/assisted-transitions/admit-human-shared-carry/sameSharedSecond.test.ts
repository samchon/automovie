import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { SHARED_CLOCK } from "./SHARED_CLOCK";
import { sameSharedSecond } from "./sameSharedSecond";

describe("sameSharedSecond", () => {
  test("reads seconds within the shared clock's tolerance as one", () => {
    assert.equal(sameSharedSecond(2, 2), true);
    assert.equal(sameSharedSecond(2, 2 + SHARED_CLOCK / 2), true);
    assert.equal(sameSharedSecond(0.1 + 0.2, 0.3), true);
  });

  test("reads seconds further apart as distinct, in either order", () => {
    assert.equal(sameSharedSecond(2, 2 + 4 * SHARED_CLOCK), false);
    assert.equal(sameSharedSecond(2 + 4 * SHARED_CLOCK, 2), false);
    assert.equal(sameSharedSecond(1, 1 + 1 / 24), false);
  });
});
