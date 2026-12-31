import type { IAutoMovieConstraintError, IAutoMovieLoudnessIntent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { resolveProductionLoudness } from "./resolveProductionLoudness";

const INTENT: IAutoMovieLoudnessIntent = { integratedLufs: -16, toleranceLu: 1, maximumTruePeakDbtp: -1 };

describe("resolveProductionLoudness", (): void => {
  test("holds the ceiling under the maximum true peak by the declared margin", (): void => {
    assert.equal(resolveProductionLoudness({ ...INTENT, limiter: { marginDb: 0 } }, []).ceilingDbtp, -1);
    assert.equal(resolveProductionLoudness({ ...INTENT, limiter: { marginDb: 2.5 } }, []).ceilingDbtp, -3.5);
  });

  test("keeps one ceiling for an intent without a limiter and one that declares another value of it", (): void => {
    const plain: number = resolveProductionLoudness(INTENT, []).ceilingDbtp;
    assert.ok(plain < INTENT.maximumTruePeakDbtp);
    assert.equal(resolveProductionLoudness({ ...INTENT, limiter: { releaseSeconds: 1 } }, []).ceilingDbtp, plain);
  });

  test("names a value outside its range by its field and goes on without it", (): void => {
    for (const [wrong, field] of [
      [{ toleranceLu: -1 }, "toleranceLu"],
      [{ limiter: { marginDb: -1 } }, "limiter.marginDb"],
      [{ limiter: { attackSeconds: -0.001 } }, "limiter.attackSeconds"],
      [{ limiter: { releaseSeconds: 0 } }, "limiter.releaseSeconds"],
    ] as const) {
      const errors: IAutoMovieConstraintError[] = [];
      const { intent, ceilingDbtp } = resolveProductionLoudness({ ...INTENT, ...wrong }, errors);
      assert.deepEqual(errors.map(({ path }) => path), [`$input.loudness.${field}`]);
      assert.equal(ceilingDbtp, resolveProductionLoudness(INTENT, []).ceilingDbtp);
      assert.ok(intent.toleranceLu >= 0 && !Object.values(intent.limiter ?? {}).length);
    }
  });
});
