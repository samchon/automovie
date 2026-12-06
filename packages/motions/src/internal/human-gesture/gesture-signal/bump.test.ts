import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { bump } from "./bump";

describe("bump", () => {
  test("rests at and outside the stroke's ends", () => {
    for (const u of [-0.5, 0, 1, 1.5]) assert.equal(bump(u), 0);
  });

  test("peaks at one mid-stroke and is sin squared between", () => {
    assert.equal(bump(0.5), 1);
    assert.ok(Math.abs(bump(0.25) - 0.5) < 1e-15);
    assert.ok(Math.abs(bump(1 / 6) - 0.25) < 1e-15);
  });

  test("rises and falls symmetrically about mid-stroke", () => {
    for (const u of [0.1, 0.2, 0.37])
      assert.ok(Math.abs(bump(u) - bump(1 - u)) < 1e-15);
  });
});
