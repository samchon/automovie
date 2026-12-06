import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareEffect } from "./prepareEffect";

describe("prepareEffect", () => {
  test("interpolates linearly between the effect's ends over the attribute", () => {
    const read = prepareEffect({ low: 0.8, high: 1.2 });
    assert.equal(read(0, 0.5), 0.8);
    assert.ok(Math.abs(read(1, 0.5) - 1.2) < 1e-15);
    assert.ok(Math.abs(read(0.25, 0.5) - 0.9) < 1e-15);
  });

  test("reads an absent attribute at the neutral value", () => {
    const read = prepareEffect({ low: 0.8, high: 1.2 });
    assert.equal(read(undefined, 0.5), read(0.5, 0.5));
  });
});
