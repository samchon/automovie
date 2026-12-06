import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCapacity } from "./prepareCapacity";

describe("prepareCapacity", () => {
  const share = prepareCapacity(2);

  test("takes the whole change when it stays under the cap", () => {
    assert.equal(share(0, 0, 1, 0), 1);
    assert.equal(share(0.5, 0, 0, 1), 1);
  });

  test("scales a change to end on the speed cap", () => {
    // From rest a 4 m/s change reaches the 2 m/s cap halfway.
    assert.equal(share(0, 0, 4, 0), 0.5);
    // Moving 1 m/s along x, a change of 3 m/s along z reaches |(1, 3a)| = 2 at a = √3 / 3.
    assert.ok(Math.abs(share(1, 0, 0, 3) - Math.sqrt(3) / 3) < 1e-15);
  });

  test("takes nothing over the cap and everything of a vanishing change", () => {
    assert.equal(share(3, 0, -1, 0), 0);
    assert.equal(share(3, 0, 0, 0), 1);
  });
});
