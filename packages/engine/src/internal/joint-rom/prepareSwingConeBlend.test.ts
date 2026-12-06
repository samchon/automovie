import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingConeBlend } from "./prepareSwingConeBlend";

describe("prepareSwingConeBlend", (): void => {
  test("admits a whole segment whose end lies inside the cone", (): void => {
    assert.equal(prepareSwingConeBlend(0, 0, 90)(60, 0), 1);
  });

  test("stops at the cone's crossing, on its inside", (): void => {
    // Along pure flexion the swing is the flexion itself: 120 t = 90 at t = 3/4.
    const t: number = prepareSwingConeBlend(0, 0, 90)(120, 0);
    assert.ok(t <= 0.75);
    assert.ok(0.75 - t <= 1e-6);
  });

  test("stops on the combined cone for a diagonal segment", (): void => {
    // At t the swing is 2 acos(cos^2(45 t)); it reaches 90 where cos^2(45 t) = cos 45.
    const t: number = prepareSwingConeBlend(0, 0, 90)(90, 90);
    const exact: number = (Math.acos(Math.sqrt(Math.SQRT1_2)) * 180) / Math.PI / 45;
    assert.ok(t <= exact);
    assert.ok(exact - t <= 1e-6);
  });
});
