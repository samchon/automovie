import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitChain } from "./admitChain";

describe("admitChain", () => {
  test("refuses an empty chain", () => {
    assert.throws(() => admitChain([]), RangeError);
  });

  test("admits a chain of one link", () => {
    assert.doesNotThrow(() =>
      admitChain([
        {
          link: "only",
          rest: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          limit: { type: "free" },
        },
      ]),
    );
  });
});
