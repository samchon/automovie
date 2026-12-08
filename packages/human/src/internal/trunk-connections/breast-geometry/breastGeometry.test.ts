import { nclose, throwsError } from "@automovie/config";
import type {
  IAutoMovieHumanBreastFootprint,
  IAutoMovieHumanTrunkFeatureFrame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createHumanBreastFootprint } from "./createHumanBreastFootprint";
import { createHumanBreastFrame } from "./createHumanBreastFrame";

describe("createHumanBreastFootprint", () => {
  test("places piecewise half-ellipse boundary rho=1 at all four cardinal poles and stays bilaterally symmetric", () => {
    const fp: IAutoMovieHumanBreastFootprint.IFootprint =
      createHumanBreastFootprint(100, 60, {
        upperToLowerRatio: 1.5,
        lateralReachRatio: 0.75,
        minLowerReachMm: 1,
      });
    assert.ok(nclose(fp.half, 75, 1e-12));
    assert.ok(nclose(fp.lower, 60, 1e-12));
    assert.ok(nclose(fp.upper, 90, 1e-12));
    assert.strictEqual(fp.rho(0, 0), 0);
    assert.ok(nclose(fp.rho(fp.half, 0), 1, 1e-12));
    assert.ok(nclose(fp.rho(-fp.half, 0), 1, 1e-12));
    assert.ok(nclose(fp.rho(0, fp.upper), 1, 1e-12));
    assert.ok(nclose(fp.rho(0, -fp.lower), 1, 1e-12));
    assert.ok(nclose(fp.rho(30, 40), fp.rho(-30, 40), 1e-12));
    assert.ok(nclose(fp.rho(30, -25), fp.rho(-30, -25), 1e-12));
  });

  test("refuses non-positive dimensions or invalid lateralReachRatio", () => {
    assert.ok(
      throwsError(
        () =>
          createHumanBreastFootprint(0, 50, {
            upperToLowerRatio: 1.5,
            lateralReachRatio: 0.8,
            minLowerReachMm: 1,
          }),
        "positive",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          createHumanBreastFootprint(80, 50, {
            upperToLowerRatio: 1.5,
            lateralReachRatio: 1.2,
            minLowerReachMm: 1,
          }),
        "(0, 1]",
      ),
    );
  });
});

describe("createHumanBreastFrame", () => {
  test("produces an orthonormal right-handed frame tilted downward by downwardTiltRad from the wall normal", () => {
    const tilt: number = Math.PI / 6;
    // Wall tangent (0, 1) along +Z => outward normal (1, 0, 0) along +X.
    const frame: IAutoMovieHumanTrunkFeatureFrame.IFrame =
      createHumanBreastFrame(
        { apex: [100, 1200, 80], tangent: [0, 1] },
        { downwardTiltRad: tilt },
      );
    assert.ok(nclose(frame.axis[0], Math.cos(tilt), 1e-12));
    assert.ok(nclose(frame.axis[1], -Math.sin(tilt), 1e-12));
    assert.ok(nclose(frame.axis[2], 0, 1e-12));

    // Check mutual orthonormality of (lateral, up, axis).
    const basis: readonly (readonly number[])[] = [
      frame.lateral,
      frame.up,
      frame.axis,
    ];
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j) {
        const dot: number =
          basis[i]![0]! * basis[j]![0]! +
          basis[i]![1]! * basis[j]![1]! +
          basis[i]![2]! * basis[j]![2]!;
        assert.ok(nclose(dot, i === j ? 1 : 0, 1e-12));
      }
  });

  test("refuses singular tilt >= pi/2 or zero wall tangent", () => {
    assert.ok(
      throwsError(
        () =>
          createHumanBreastFrame(
            { apex: [0, 0, 0], tangent: [0, 1] },
            { downwardTiltRad: Math.PI / 2 },
          ),
        "strictly within",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          createHumanBreastFrame(
            { apex: [0, 0, 0], tangent: [0, 0] },
            { downwardTiltRad: 0.2 },
          ),
        "non-zero",
      ),
    );
  });
});
