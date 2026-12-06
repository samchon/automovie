import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanForceBreakingTime } from "./readHumanForceBreakingTime";

describe("readHumanForceBreakingTime", () => {
  test("solves t = ln(1 + e m f² / F) / f", () => {
    // e m f² / F = e - 1 makes the logarithm 1, so the base breaks after 1 / f seconds.
    assert.ok(Math.abs(readHumanForceBreakingTime({ mass: 1, frequency: 1, edge: 1, force: 1 / (Math.E - 1) }) - 1) < 1e-12);
    assert.ok(Math.abs(readHumanForceBreakingTime({ mass: 2, frequency: 4, edge: 0.5, force: 16 / (Math.E - 1) }) - 0.25) < 1e-12);
  });

  test("takes longer under a weaker pull and never breaks under none", () => {
    const props = { mass: 70, frequency: 3, edge: 0.1 };
    assert.ok(readHumanForceBreakingTime({ ...props, force: 100 }) > readHumanForceBreakingTime({ ...props, force: 200 }));
    assert.equal(readHumanForceBreakingTime({ ...props, force: 0 }), Number.POSITIVE_INFINITY);
    assert.equal(readHumanForceBreakingTime({ ...props, force: -1 }), Number.POSITIVE_INFINITY);
  });
});
