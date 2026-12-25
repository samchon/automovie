import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCubicPieceOperations as Cubic } from "../../index";

describe("stagedCurveVariation and stagedCurveVaries", (): void => {
  test("detects a stationary curve vs an interior cubic excursion and a repeated rise", (): void => {
    const still: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 2),
      coefficients: Float64Array.of(1.5, 0, 0, 0, -3.2, 0, 0, 0, 0.4, 0, 0, 0),
    };
    assert.equal(Cubic.stagedCurveVariation(still), 0);
    assert.equal(Cubic.stagedCurveVaries(still), false);

    // Parabolic arch 4 * t * (1 - t) on [0, 1]: returns to 0 at endpoints, peaks at 1 at t = 0.5.
    const arch: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 4, -4, 0),
    };
    assert.ok(Math.abs(Cubic.stagedCurveVariation(arch) - 1) < 1e-12);
    assert.equal(Cubic.stagedCurveVaries(arch), true);

    // Tiny rounding jitter below tolerance stays stationary; explicit tighter tolerance flags it.
    const jitter: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(2, 1e-11, 0, 0),
    };
    assert.equal(Cubic.stagedCurveVaries(jitter), false);
    assert.equal(Cubic.stagedCurveVaries(jitter, 1e-12), true);

    // Constant piece with non-zero repeat rise across 3 passes moves by 2 * 0.25 = 0.5.
    const climbing: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0),
      repeats: { count: 3, rise: Float64Array.of(0.25) },
    };
    assert.ok(Math.abs(Cubic.stagedCurveVariation(climbing) - 0.5) < 1e-12);
    assert.equal(Cubic.stagedCurveVaries(climbing), true);
  });
});
