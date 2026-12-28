import { describe, expect, it } from "vitest";

import * as AutoMovieGeometryUnitStepOperations from "./AutoMovieGeometryUnitStepOperations";

describe("AutoMovieGeometryUnitStepOperations", () => {
  it("evaluates the derivatives of smoothstep and cosineEase and the ramp accurately", () => {
    const U = AutoMovieGeometryUnitStepOperations;
    const eps = 1e-6;
    for (const u of [0.15, 0.5, 0.85]) {
      expect(U.smoothstepAcceleration(u)).toBe(6 - 12 * u);
      const fdCos = (U.cosineEase(u + eps) - U.cosineEase(u - eps)) / (2 * eps);
      expect(Math.abs(U.cosineEaseRate(u) - fdCos)).toBeLessThan(1e-8);
    }
    expect(U.smoothRamp(1.0, 1.0, 2.0)).toBe(0);
    expect(U.smoothRamp(2.0, 1.0, 2.0)).toBeCloseTo(0.5, 15);
    expect(U.smoothRamp(3.0, 1.0, 2.0)).toBe(1);
  });

  it("holds the steps with ends outside them and passes their middle at one half", () => {
    const U = AutoMovieGeometryUnitStepOperations;
    for (const [u, share] of [[-2, 0], [0, 0], [0.5, 0.5], [1, 1], [7, 1]] as const) {
      expect(U.smootherstepClamped(u)).toBe(share);
      // The same step between two places, rising and falling.
      expect(U.smoothstepBetween(-3, 5, 8 * u - 3)).toBe(share);
      expect(U.smoothstepBetween(5, -3, 5 - 8 * u)).toBe(share);
    }
    expect(U.smoothstepBetween(-3, 5, -1)).toBe(0.15625);
    expect(U.smoothstepBetween(5, -3, 3)).toBe(0.15625);

    for (const u of [0.125, 0.25, 0.75, 0.875])
      expect(U.smootherstepClamped(u)).toBeCloseTo(U.smootherstep(u), 15);
    // Beside the end the step stays within its bounds.
    expect(U.smootherstepClamped(1 - Number.EPSILON / 2)).toBeLessThanOrEqual(1);
  });
});
