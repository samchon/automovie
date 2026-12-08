import { nclose, throwsError } from "@automovie/config";
import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanEyeLawInput } from "./IHumanEyeLawInput";
import type { IHumanEyeLawParams } from "./IHumanEyeLawParams";
import { humanEyeLawCanthi } from "./humanEyeLawCanthi";
import { humanEyeLawMargin } from "./humanEyeLawMargin";
import { humanEyeLawPoint } from "./humanEyeLawPoint";
import { humanEyeLawRadius } from "./humanEyeLawRadius";

function syntheticEyeParams(): IHumanEyeLawParams {
  return {
    medialCanthusDropMm: 3.5,
    upperRadialProfile: [
      3.0, 2.6, 2.0, 1.5, 1.2, 1.05, 1.0, 1.05, 1.2, 1.5, 2.0, 2.6, 3.0,
    ],
    lowerRadialProfile: [
      2.2, 1.7, 1.35, 1.12, 1.02, 1.0, 1.02, 1.12, 1.35, 1.7, 2.2,
    ],
    defaultGlobeRadiusMm: 12,
    defaultUpperLidThicknessMm: 2.5,
  };
}

function syntheticEye(): IHumanEyeLawInput {
  return {
    length: 30,
    above: 4,
    below: 5,
    tilt: 6,
  };
}

describe("humanEyeLaw", () => {
  test("matches MRD1 at 90 deg, MRD2 at 270 deg, and closes the fissure identically at blink = 1", () => {
    const eye: IHumanEyeLawInput = syntheticEye();
    const params: IHumanEyeLawParams = syntheticEyeParams();

    assert.ok(nclose(humanEyeLawMargin(eye, 90, 0, params), eye.above, 1e-12));
    assert.ok(nclose(humanEyeLawMargin(eye, 270, 0, params), eye.below, 1e-12));

    // At blink = 1, the upper margin at bearing theta closes down to -lower(360 - theta)
    // along the vertical axis, meeting the lower margin identically at the pupil meridian (90 deg).
    for (const deg of [30, 60, 90, 120, 150]) {
      const upperClosed: AutoMovieVector2Tuple = humanEyeLawPoint(
        eye,
        deg,
        1,
        params,
      );
      const lowerOpen: AutoMovieVector2Tuple = humanEyeLawPoint(
        eye,
        360 - deg,
        0,
        params,
      );
      assert.ok(nclose(upperClosed[1], lowerOpen[1], 1e-12));
    }
    const pupilClosed: AutoMovieVector2Tuple = humanEyeLawPoint(
      eye,
      90,
      1,
      params,
    );
    assert.ok(nclose(pupilClosed[0], 0, 1e-12));
    assert.ok(nclose(pupilClosed[1], -eye.below, 1e-12));
  });

  test("positions bilateral canthi with exact chord length and tilt angle", () => {
    const eye: IHumanEyeLawInput = syntheticEye();
    const params: IHumanEyeLawParams = syntheticEyeParams();
    const [endo, exo]: [AutoMovieVector2Tuple, AutoMovieVector2Tuple] =
      humanEyeLawCanthi(eye, params);

    const dz: number = exo[0] - endo[0];
    const dy: number = exo[1] - endo[1];
    assert.ok(nclose(Math.hypot(dz, dy), eye.length, 1e-12));
    assert.ok(
      nclose((Math.atan2(dy, dz) * 180) / Math.PI, eye.tilt, 1e-12),
    );
    assert.ok(nclose(endo[1], -params.medialCanthusDropMm, 1e-12));
    // Midpoint sits at horizontal origin.
    assert.ok(nclose((endo[0] + exo[0]) / 2, 0, 1e-12));
  });

  test("computes concentric palpebral shell radius as globeRadiusMm + lidThicknessMm", () => {
    const params: IHumanEyeLawParams = syntheticEyeParams();
    assert.ok(nclose(humanEyeLawRadius(12, 2.5, params), 14.5, 1e-12));
    assert.ok(nclose(humanEyeLawRadius(11.5, 0, params), 11.5, 1e-12));
  });

  test("refuses out-of-range blink, uncalibrated bearings, or non-positive inputs", () => {
    const eye: IHumanEyeLawInput = syntheticEye();
    const params: IHumanEyeLawParams = syntheticEyeParams();

    assert.ok(
      throwsError(() => humanEyeLawMargin(eye, 90, 1.2, params), "blink"),
    );
    assert.ok(
      throwsError(() => humanEyeLawMargin(eye, 188, 0, params), "no margin"),
    );
    assert.ok(
      throwsError(
        () => humanEyeLawCanthi({ ...eye, length: 0 }),
        "positive",
      ),
    );
    assert.ok(throwsError(() => humanEyeLawRadius(0, 2, params), "positive"));
    assert.ok(
      throwsError(() => humanEyeLawRadius(12, -0.5, params), "non-negative"),
    );
  });
});
