import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanCrotchProfile } from "./IHumanCrotchProfile";
import { buildHumanCrotchHostCut } from "./buildHumanCrotchHostCut";
import { evaluateHumanCrotchHostCutRise } from "./evaluateHumanCrotchHostCutRise";
import { scaleHumanCrotchProfile } from "./scaleHumanCrotchProfile";

const SYNTHETIC_PROFILE: IHumanCrotchProfile = {
  knots: [
    { alongM: 0.01, depthM: 0.004 },
    { alongM: 0.03, depthM: 0.006 },
    { alongM: 0.05, depthM: 0.004 },
  ],
  corner: 1.0,
};

describe("evaluateHumanCrotchHostCutRise", () => {
  test("vanishes through second order at both forks, peaks at ±pi/2, and is bilaterally symmetric", () => {
    const peak: number = 12;
    const origin: number = 0.25;
    for (const fork of [origin, origin + Math.PI]) {
      const [v, d1, d2]: [number, number, number] =
        evaluateHumanCrotchHostCutRise(fork, peak, origin);
      assert.ok(nclose(v, 0, 1e-12));
      assert.ok(nclose(d1, 0, 1e-12));
      assert.ok(nclose(d2, 0, 1e-12));
    }
    for (const side of [1, -1]) {
      const [v, d1, d2]: [number, number, number] =
        evaluateHumanCrotchHostCutRise(
          origin + (side * Math.PI) / 2,
          peak,
          origin,
        );
      assert.ok(nclose(v, peak, 1e-12));
      assert.ok(nclose(d1, 0, 1e-12));
      assert.ok(nclose(d2, -4 * peak, 1e-12));
    }
    for (const offset of [0.2, 0.7, 1.1, 2.3]) {
      const left: [number, number, number] = evaluateHumanCrotchHostCutRise(
        origin + offset,
        peak,
        origin,
      );
      const right: [number, number, number] = evaluateHumanCrotchHostCutRise(
        origin - offset,
        peak,
        origin,
      );
      assert.ok(nclose(left[0], right[0], 1e-12));
      assert.ok(nclose(left[1], -right[1], 1e-12));
      assert.ok(nclose(left[2], right[2], 1e-12));
    }
  });

  test("analytical first and second derivatives match central finite differences", () => {
    const peak: number = 15;
    const h: number = 1e-5;
    for (const theta of [0.1, 0.5, 1.0, 1.8, 2.6]) {
      const [, d1, d2]: [number, number, number] =
        evaluateHumanCrotchHostCutRise(theta, peak, 0);
      const [vPlus, d1Plus]: [number, number, number] =
        evaluateHumanCrotchHostCutRise(theta + h, peak, 0);
      const [vMinus, d1Minus]: [number, number, number] =
        evaluateHumanCrotchHostCutRise(theta - h, peak, 0);
      assert.ok(nclose((vPlus - vMinus) / (2 * h), d1, 1e-6));
      assert.ok(nclose((d1Plus - d1Minus) / (2 * h), d2, 1e-5));
    }
  });

  test("converts mm rise to metres and refuses negative rise", () => {
    const cut = buildHumanCrotchHostCut({
      hostCutRiseMm: 14,
      hostCutOriginPhaseRad: 0.1,
    });
    assert.ok(nclose(cut.riseMetres, 0.014, 1e-12));
    assert.strictEqual(cut.originPhase, 0.1);
    assert.ok(
      throwsError(() => evaluateHumanCrotchHostCutRise(1, -0.5), "non-negative"),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanCrotchHostCut({
            hostCutRiseMm: -1,
            hostCutOriginPhaseRad: 0,
          }),
        "non-negative",
      ),
    );
  });
});

describe("scaleHumanCrotchProfile", () => {
  test("returns reference identity at (1, 1), scales along linearly by depth and depth by geometric mean, and round-trips", () => {
    assert.strictEqual(
      scaleHumanCrotchProfile(SYNTHETIC_PROFILE, 1, 1),
      SYNTHETIC_PROFILE,
    );
    const scaled: IHumanCrotchProfile = scaleHumanCrotchProfile(
      SYNTHETIC_PROFILE,
      1.44,
      0.25,
    );
    // sqrt(1.44 * 0.25) = sqrt(0.36) = 0.6 exactly.
    assert.strictEqual(scaled.corner, SYNTHETIC_PROFILE.corner);
    scaled.knots.forEach((knot, i: number): void => {
      assert.ok(
        nclose(knot.alongM, SYNTHETIC_PROFILE.knots[i]!.alongM * 1.44, 1e-12),
      );
      assert.ok(
        nclose(knot.depthM, SYNTHETIC_PROFILE.knots[i]!.depthM * 0.6, 1e-12),
      );
    });
    const roundTrip: IHumanCrotchProfile = scaleHumanCrotchProfile(
      scaled,
      1 / 1.44,
      1 / 0.25,
    );
    roundTrip.knots.forEach((knot, i: number): void => {
      assert.ok(
        nclose(knot.alongM, SYNTHETIC_PROFILE.knots[i]!.alongM, 1e-12),
      );
      assert.ok(
        nclose(knot.depthM, SYNTHETIC_PROFILE.knots[i]!.depthM, 1e-12),
      );
    });
  });

  test("refuses non-positive caliper ratios or disordered profile knots", () => {
    assert.ok(
      throwsError(
        () => scaleHumanCrotchProfile(SYNTHETIC_PROFILE, 0, 1),
        "positive hip caliper ratios",
      ),
    );
    assert.ok(
      throwsError(
        () => scaleHumanCrotchProfile(SYNTHETIC_PROFILE, 1, -0.5),
        "positive hip caliper ratios",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          scaleHumanCrotchProfile(
            {
              knots: [
                { alongM: 0.02, depthM: 0.003 },
                { alongM: 0.01, depthM: 0.004 },
              ],
              corner: 1,
            },
            1.1,
            1.1,
          ),
        "strictly increasing",
      ),
    );
  });
});
