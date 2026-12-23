import type { IAutoMovieLoudnessIntent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { resolveProductionLoudness } from "./resolveProductionLoudness";

const INTENT: IAutoMovieLoudnessIntent = { integratedLufs: -16, toleranceLu: 1, maximumTruePeakDbtp: -1 };

describe("resolveProductionLoudness", (): void => {
  test("holds the ceiling under the maximum true peak by the declared margin", (): void => {
    assert.equal(resolveProductionLoudness({ ...INTENT, limiter: { marginDb: 0 } }).ceilingDbtp, -1);
    assert.equal(resolveProductionLoudness({ ...INTENT, limiter: { marginDb: 2.5 } }).ceilingDbtp, -3.5);
  });

  test("keeps one ceiling for an intent without a limiter and one that declares another value of it", (): void => {
    const plain: number = resolveProductionLoudness(INTENT).ceilingDbtp;
    assert.ok(plain < INTENT.maximumTruePeakDbtp);
    assert.equal(resolveProductionLoudness({ ...INTENT, limiter: { releaseSeconds: 1 } }).ceilingDbtp, plain);
  });

  test("refuses a limiter value outside its range by its field", (): void => {
    for (const [limiter, field] of [
      [{ marginDb: -1 }, /limiter\.marginDb must be nonnegative/u],
      [{ attackSeconds: -0.001 }, /limiter\.attackSeconds must be nonnegative/u],
      [{ releaseSeconds: 0 }, /limiter\.releaseSeconds must be positive/u],
    ] as const)
      assert.throws((): unknown => resolveProductionLoudness({ ...INTENT, limiter }), field);
  });
});
