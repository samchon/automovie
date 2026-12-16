import { nclose, throwsError } from "@automovie/config";
import type { IAutoMovieHumanConicLoft } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanConicSectionLimb } from "../../conic/conic-section/humanConicSectionLimb";
import type { IHumanTipDomeStart } from "./IHumanTipDomeStart";
import { applyHumanDigitTipDome } from "./applyHumanDigitTipDome";
import { humanTipDomeRadius } from "./humanTipDomeRadius";
import { humanTipDomeStart } from "./humanTipDomeStart";

/** Synthetic straight conic family with constant circular cross-section `R` and optional cornered shoulder. */
function syntheticDigitFamily(
  radiusMm: number,
  poleMm: number,
  shoulder: number = Math.SQRT2 - 1,
): IAutoMovieHumanConicLoft.IFamily {
  const knots: number[] = [0, 10, 40, 70];
  return {
    name: "synthetic.digit",
    centres: [
      [0, 0, 0],
      [poleMm, 0, 0],
    ],
    halves: [],
    up: [0, 1, 0],
    layout: humanConicSectionLimb(0),
    knots,
    values: [
      knots.map((): number => radiusMm),
      knots.map((): number => 0),
      knots.map((): number => 0),
      knots.map((): number => radiusMm),
      knots.map((): number => -radiusMm),
      knots.map((): number => 0),
      knots.map((): number => 0),
      knots.map((): number => -radiusMm),
      knots.map((): number => shoulder),
      knots.map((): number => Math.SQRT2 - 1),
      knots.map((): number => Math.SQRT2 - 1),
      knots.map((): number => Math.SQRT2 - 1),
    ],
    tips: [null, { from: 70, tip: poleMm, own: true }],
  };
}

describe("humanTipDomeStart", () => {
  test("matches exact closed forms for constant reach and linearly tapering reach", () => {
    // Constant reach R = 6, pole = 80, share = 1.25 => from = 80 - 7.5 = 72.5.
    const constant: IHumanTipDomeStart = humanTipDomeStart(
      (): number => 6,
      80,
      1.25,
      10,
    );
    assert.strictEqual(constant.held, false);
    assert.ok(nclose(constant.from, 72.5, 1e-12));

    // Linear taper: reach(s) = 10 - 0.05 * s, pole = 100, share = 1.5.
    // Closed-form solution of 100 - s = 1.5 * (10 - 0.05 * s):
    // 100 - 15 = s * (1 - 0.075) => s = 85 / 0.925.
    const expected: number = 85 / 0.925;
    const tapered: IHumanTipDomeStart = humanTipDomeStart(
      (s: number): number => 10 - 0.05 * s,
      100,
      1.5,
      10,
    );
    assert.strictEqual(tapered.held, false);
    assert.ok(nclose(tapered.from, expected, 1e-12));
  });

  test("moves dome start monotonically proximally as lengthOverReach grows and reports held when too short", () => {
    function reach(s: number): number {
      return 8 - 0.04 * s;
    }
    let previous: number = Infinity;
    for (const share of [0.5, 0.9, 1.3, 1.8, 2.5]) {
      const result: IHumanTipDomeStart = humanTipDomeStart(
        reach,
        80,
        share,
        10,
      );
      assert.strictEqual(result.held, false);
      assert.ok(result.from < previous);
      previous = result.from;
    }

    // Requested dome length 20 * 6 = 120 exceeds available span 80 - 10 = 70 => held at least.
    const shortPart: IHumanTipDomeStart = humanTipDomeStart(
      (): number => 6,
      80,
      20,
      10,
    );
    assert.strictEqual(shortPart.held, true);
    assert.strictEqual(shortPart.from, 10);
  });

  test("refuses non-positive share, non-positive reach, inverted pole/least, or invalid halvings", () => {
    for (const invalid of [NaN, Infinity, -Infinity]) {
      assert.ok(
        throwsError(() => humanTipDomeStart((): number => invalid, 50, 1, 10), "reach"),
      );
      assert.ok(
        throwsError(() => humanTipDomeStart((): number => 5, 50, invalid, 10), "share"),
      );
    }
    assert.ok(
      throwsError(() => humanTipDomeStart((): number => 5, 50, 0, 10), "share"),
    );
    assert.ok(
      throwsError(
        () => humanTipDomeStart((): number => 5, 10, 1, 10),
        "earliest start",
      ),
    );
    assert.ok(
      throwsError(
        () => humanTipDomeStart((): number => 0, 50, 1, 10),
        "not positive",
      ),
    );
    assert.ok(
      throwsError(
        () => humanTipDomeStart((): number => 5, 50, 1, 10, 0),
        "halvings",
      ),
    );
  });
});

describe("humanTipDomeRadius", () => {
  test("satisfies exact half-ellipsoid boundary values and strict monotonic decrease", () => {
    const R: number = 8;
    const H: number = 12;
    assert.ok(nclose(humanTipDomeRadius(0, H, R), R, 1e-12));
    assert.ok(
      nclose(humanTipDomeRadius(H / 2, H, R), (R * Math.sqrt(3)) / 2, 1e-12),
    );
    assert.strictEqual(humanTipDomeRadius(H, H, R), 0);

    let prev: number = Infinity;
    for (let k: number = 0; k <= 12; ++k) {
      const r: number = humanTipDomeRadius(k, H, R);
      assert.ok(r < prev);
      prev = r;
    }

    assert.ok(
      throwsError(() => humanTipDomeRadius(-1, H, R), "distanceFromBaseMm"),
    );
    assert.ok(
      throwsError(() => humanTipDomeRadius(H + 1, H, R), "distanceFromBaseMm"),
    );
    assert.ok(throwsError(() => humanTipDomeRadius(0, 0, R), "domeLengthMm"));
    assert.ok(throwsError(() => humanTipDomeRadius(0, H, 0), "baseReachMm"));
  });
});

describe("applyHumanDigitTipDome", () => {
  test("places proportional dome start, sets capRings, and activates corner turn iff a shoulder lies below leastShoulder", () => {
    // Radius = 8, pole = 80, share = 1.5 => exact dome start = 80 - 12 = 68 (<= last knot 70).
    const smooth: IAutoMovieHumanConicLoft.IFamily = syntheticDigitFamily(
      8,
      80,
      0.4,
    );
    const domedSmooth: IAutoMovieHumanConicLoft.IFamily =
      applyHumanDigitTipDome(smooth, {
        lengthOverReach: 1.5,
        capRings: 24,
        leastShoulder: 0.3,
        corneredPhaseTurnRad: 0.12,
      });
    assert.ok(nclose(domedSmooth.tips![1]!.from, 68, 1e-12));
    assert.strictEqual(domedSmooth.tips![1]!.rings, 24);
    assert.strictEqual(domedSmooth.layout.least, 0.3);
    assert.strictEqual(domedSmooth.turn, undefined);

    // With a cornered shoulder (0.2 < leastShoulder 0.3), turn spacing activates.
    const cornered: IAutoMovieHumanConicLoft.IFamily = syntheticDigitFamily(
      8,
      80,
      0.2,
    );
    const domedCornered: IAutoMovieHumanConicLoft.IFamily =
      applyHumanDigitTipDome(cornered, {
        lengthOverReach: 1.5,
        capRings: 24,
        leastShoulder: 0.3,
        corneredPhaseTurnRad: 0.12,
      });
    assert.strictEqual(domedCornered.turn, 0.12);
    assert.strictEqual(domedCornered.layout.least, 0.3);
  });

  test("refuses invalid dome params or missing distal tip", () => {
    const family: IAutoMovieHumanConicLoft.IFamily = syntheticDigitFamily(
      6,
      75,
    );
    assert.ok(
      throwsError(
        () =>
          applyHumanDigitTipDome(family, {
            lengthOverReach: 0,
            capRings: 20,
          }),
        "lengthOverReach",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          applyHumanDigitTipDome(family, {
            lengthOverReach: 1,
            capRings: 1,
          }),
        "capRings",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          applyHumanDigitTipDome(
            { ...family, tips: [null, null] },
            { lengthOverReach: 1, capRings: 12 },
          ),
        "distal tip",
      ),
    );
  });
});
