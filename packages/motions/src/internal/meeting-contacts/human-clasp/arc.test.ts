import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { arc } from "./arc";

describe("arc", () => {
  test("carries degrees as the millimetres they swing at a length in metres", () => {
    // A half turn at 0.1 m sweeps pi * 100 mm; a quarter turn at 0.2 m the same.
    assert.ok(Math.abs(arc(180, 0.1) - Math.PI * 100) < 1e-12);
    assert.ok(Math.abs(arc(90, 0.2) - Math.PI * 100) < 1e-12);
    // One radian at one metre is 1000 mm.
    assert.ok(Math.abs(arc(180 / Math.PI, 1) - 1000) < 1e-9);
  });

  test("is zero at no turn or no length and keeps the turn's sign", () => {
    assert.equal(arc(0, 0.2), 0);
    assert.equal(arc(30, 0), 0);
    assert.equal(arc(-30, 0.2), -arc(30, 0.2));
  });
});
