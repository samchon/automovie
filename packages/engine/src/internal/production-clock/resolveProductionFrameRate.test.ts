import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveProductionFrameRate } from "./resolveProductionFrameRate";

describe("resolveProductionFrameRate", (): void => {
  test("takes the scalar fps when no exact rate is given", (): void => {
    assert.deepEqual(resolveProductionFrameRate({ fps: 25 }), { numerator: 25, denominator: 1 });
  });

  test("takes the exact rate, reduced, when fps equals its quotient", (): void => {
    assert.deepEqual(resolveProductionFrameRate({ fps: 30_000 / 1_001, frameRate: { numerator: 60_000, denominator: 2_002 } }), {
      numerator: 30_000,
      denominator: 1_001,
    });
  });

  test("refuses an fps that differs from the exact rate", (): void => {
    assert.throws(
      () => resolveProductionFrameRate({ fps: 30, frameRate: { numerator: 30_000, denominator: 1_001 } }),
      /fps 30 does not equal its exact 30000\/1001/,
    );
  });
});
