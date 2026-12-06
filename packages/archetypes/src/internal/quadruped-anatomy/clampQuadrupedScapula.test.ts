import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clampQuadrupedScapula } from "./clampQuadrupedScapula";

describe("clampQuadrupedScapula", (): void => {
  test("keeps a turn inside half the range either way", (): void => {
    for (const angle of [0, 0.1, -0.1])
      assert.equal(clampQuadrupedScapula(angle, 20), angle);
  });

  test("clamps a turn to half the range, in radians", (): void => {
    assert.equal(clampQuadrupedScapula(1, 20), Math.PI / 18);
    assert.equal(clampQuadrupedScapula(-1, 20), -Math.PI / 18);
    assert.equal(clampQuadrupedScapula(0.5, 0), 0);
  });
});
