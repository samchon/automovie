import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { floorQuadrupedPoleSwing } from "./floorQuadrupedPoleSwing";

describe("floorQuadrupedPoleSwing", (): void => {
  test("reads the nominal floor without a surface", (): void => {
    assert.equal(floorQuadrupedPoleSwing({ z: 4 }, 3), 0);
  });

  test("reads the support plane's height beneath the footprint", (): void => {
    // 0.6 (x - 1) + 0.8 (y - 2) = 0 falls three quarters of a metre per metre.
    const across: number = floorQuadrupedPoleSwing(
      { z: 0, surface: { point: { x: 1, y: 2, z: 3 }, normal: { x: 0.6, y: 0.8, z: 0 } } },
      5,
    );
    assert.ok(Math.abs(across + 1) < 1e-12, String(across));
    const along: number = floorQuadrupedPoleSwing(
      { z: 7, surface: { point: { x: 1, y: 2, z: 3 }, normal: { x: 0, y: 0.8, z: 0.6 } } },
      5,
    );
    assert.ok(Math.abs(along + 1) < 1e-12, String(along));
  });
});
