import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { fitUnmadeBoundSinusoid } from "./fitUnmadeBoundSinusoid";

describe("fitUnmadeBoundSinusoid", () => {
  test("reconstructs exact constant, cosine, and sine coefficients from values at 0, 90, and 180 degrees", () => {
    // f(theta) = 1 + 4*cos(theta) - 2*sin(theta) -> f(0)=5, f(90)=-1, f(180)=-3
    const sinusoid: IAutoMovieSwivelArcs.ISinusoid = fitUnmadeBoundSinusoid([
      5, -1, -3,
    ]);
    assert.ok(Math.abs(sinusoid.a - 1) < 1e-12);
    assert.ok(Math.abs(sinusoid.b - 4) < 1e-12);
    assert.ok(Math.abs(sinusoid.c - -2) < 1e-12);

    const evaluate = (degrees: number): number => {
      const radians: number = (degrees * Math.PI) / 180;
      return (
        sinusoid.a +
        sinusoid.b * Math.cos(radians) +
        sinusoid.c * Math.sin(radians)
      );
    };
    assert.ok(Math.abs(evaluate(0) - 5) < 1e-12);
    assert.ok(Math.abs(evaluate(90) - -1) < 1e-12);
    assert.ok(Math.abs(evaluate(180) - -3) < 1e-12);
    assert.ok(Math.abs(evaluate(270) - 3) < 1e-12);
  });
});
