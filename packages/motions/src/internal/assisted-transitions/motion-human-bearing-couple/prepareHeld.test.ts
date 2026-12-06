import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHeld } from "./prepareHeld";

describe("prepareHeld", () => {
  const at = { reach: 0.2, start: 0.5, end: 1.5, back: 1.8 };

  test("holds from the reach up to, not at, the let-go before the clock's end", () => {
    const held = prepareHeld(at, 2);
    assert.deepEqual(
      [0.19, 0.2, 1, 1.79, 1.8].map(held),
      [false, true, true, true, false],
    );
  });

  test("keeps holding past a let-go that falls on or after the clock's end", () => {
    for (const end of [1.8, 1.5]) {
      const held = prepareHeld(at, end);
      assert.equal(held(1.8), true, `end ${end}`);
      assert.equal(held(60), true, `end ${end}`);
      assert.equal(held(0.1), false, `end ${end}`);
    }
  });
});
