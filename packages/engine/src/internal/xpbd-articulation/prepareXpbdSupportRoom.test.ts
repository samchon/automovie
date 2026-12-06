import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareXpbdSupportRoom } from "./prepareXpbdSupportRoom";

describe("prepareXpbdSupportRoom", () => {
  const room = prepareXpbdSupportRoom(0.5);

  test("leaves the impulse a force bound still allows over the step", () => {
    assert.equal(room({ force: 10, given: 2 }), 3);
  });

  test("leaves no room once contact gave the bound or the bound is negative", () => {
    assert.equal(room({ force: 10, given: 6 }), 0);
    assert.equal(room({ force: -4, given: 0 }), 0);
  });
});
