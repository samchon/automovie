import { describe, expect, it } from "vitest";

import { AutoMovieGeometryCounterRandomOperations } from "./AutoMovieGeometryCounterRandomOperations";

describe("AutoMovieGeometryCounterRandomOperations", () => {
  it("draws Box-Muller normals and inverse-CDF exponentials deterministically", () => {
    const [z0, z1] = AutoMovieGeometryCounterRandomOperations.drawNormal(
      Math.exp(-0.5),
      0.25,
    );
    expect(Math.abs(z0)).toBeLessThan(1e-15);
    expect(Math.abs(z1 - 1)).toBeLessThan(1e-15);

    const expVal = AutoMovieGeometryCounterRandomOperations.drawExponential(
      1 - Math.exp(-2),
      4,
    );
    expect(Math.abs(expVal - 0.5)).toBeLessThan(1e-15);
  });
});
