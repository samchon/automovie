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
});
