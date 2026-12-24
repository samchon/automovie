import { describe, expect, it } from "vitest";

import { AutoMovieGeometryUnitStepOperations } from "./AutoMovieGeometryUnitStepOperations";

describe("AutoMovieGeometryUnitStepOperations", () => {
  it("evaluates smoothstep/cosineEase derivatives and smoothRamp accurately", () => {
    const U = AutoMovieGeometryUnitStepOperations;
    const eps = 1e-6;
    for (const u of [0.15, 0.5, 0.85]) {
      const fdSmooth = (U.smoothstep(u + eps) - U.smoothstep(u - eps)) / (2 * eps);
      expect(Math.abs(U.smoothstepRate(u) - fdSmooth)).toBeLessThan(1e-8);
      const fdAccel = (U.smoothstepRate(u + eps) - U.smoothstepRate(u - eps)) / (2 * eps);
      expect(Math.abs(U.smoothstepAcceleration(u) - fdAccel)).toBeLessThan(1e-8);
      const fdCos = (U.cosineEase(u + eps) - U.cosineEase(u - eps)) / (2 * eps);
      expect(Math.abs(U.cosineEaseRate(u) - fdCos)).toBeLessThan(1e-8);
    }
    expect(U.smoothRamp(1.0, 1.0, 2.0)).toBe(0);
    expect(U.smoothRamp(2.0, 1.0, 2.0)).toBeCloseTo(0.5, 15);
    expect(U.smoothRamp(3.0, 1.0, 2.0)).toBe(1);
  });
});
