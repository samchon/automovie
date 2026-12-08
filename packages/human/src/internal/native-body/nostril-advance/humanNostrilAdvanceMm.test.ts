import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanNostrilAdvanceParams } from "./IHumanNostrilAdvanceParams";
import { humanNostrilAdvanceMm } from "./humanNostrilAdvanceMm";

const PARAMS: IHumanNostrilAdvanceParams = {
  coupledMm: 4,
  excessMm: 10,
};

describe("humanNostrilAdvanceMm", () => {
  test("vanishes at unit baseline and across the non-advancing shrunken-or-broad cone", () => {
    for (const [depth, breadth] of [
      [1, 1],
      [0.8, 0.8],
      [0.85, 1.15],
      [1, 1.25],
      [0.5, 0.9],
    ] as const) {
      assert.strictEqual(humanNostrilAdvanceMm(depth, breadth, PARAMS), 0);
    }
  });

  test("decomposes coupled isotropic growth and depth-over-breadth excess additively and stays non-negative", () => {
    // Pure coupled isotropic growth: d = b = 1.25 => coupled = 0.25, excess = 0.
    assert.ok(nclose(humanNostrilAdvanceMm(1.25, 1.25, PARAMS), 1.0, 1e-12));
    // Pure leptorrhine excess with b <= 1: d = 1.2, b = 0.9 => coupled = 0, excess = 0.3.
    assert.ok(nclose(humanNostrilAdvanceMm(1.2, 0.9, PARAMS), 3.0, 1e-12));
    // Combined coupled growth + excess: d = 1.4, b = 1.1 => coupled = 0.1, excess = 0.3.
    assert.ok(nclose(humanNostrilAdvanceMm(1.4, 1.1, PARAMS), 3.4, 1e-12));
    // Positive homogeneity in parameter coefficients.
    const doubled: IHumanNostrilAdvanceParams = {
      coupledMm: PARAMS.coupledMm * 2,
      excessMm: PARAMS.excessMm * 2,
    };
    assert.ok(
      nclose(
        humanNostrilAdvanceMm(1.4, 1.1, doubled),
        2 * humanNostrilAdvanceMm(1.4, 1.1, PARAMS),
        1e-12,
      ),
    );
  });

  test("is monotonically non-decreasing in depth and continuous across mode ridges", () => {
    const grid: readonly number[] = [0.6, 0.8, 0.95, 1, 1.05, 1.2, 1.5];
    for (const breadth of grid) {
      let previous: number = -Infinity;
      for (const depth of grid) {
        const value: number = humanNostrilAdvanceMm(depth, breadth, PARAMS);
        assert.ok(value >= 0);
        assert.ok(value >= previous - 1e-12);
        previous = value;
      }
    }
    // Continuity across the d = b ridge at d = 1.2.
    const eps: number = 1e-7;
    const atRidge: number = humanNostrilAdvanceMm(1.2, 1.2, PARAMS);
    const belowRidge: number = humanNostrilAdvanceMm(1.2, 1.2 - eps, PARAMS);
    const aboveRidge: number = humanNostrilAdvanceMm(1.2, 1.2 + eps, PARAMS);
    assert.ok(nclose(belowRidge, atRidge, 1e-5));
    assert.ok(nclose(aboveRidge, atRidge, 1e-5));
  });

  test("refuses non-positive caliper ratios or negative advance coefficients", () => {
    assert.ok(
      throwsError(
        () => humanNostrilAdvanceMm(0, 1, PARAMS),
        "positive nasal caliper ratios",
      ),
    );
    assert.ok(
      throwsError(
        () => humanNostrilAdvanceMm(1, -0.5, PARAMS),
        "positive nasal caliper ratios",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanNostrilAdvanceMm(1.2, 1, { coupledMm: -1, excessMm: 5 }),
        "non-negative",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          humanNostrilAdvanceMm(1.2, 1, { coupledMm: 2, excessMm: -0.1 }),
        "non-negative",
      ),
    );
  });
});
