import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_motion_cubic_bezier_easing(): void {
  // 1. Complementary controls.
  const forward = AutoMovieEngineMotionSampling.prepareCubicBezierEasing([
    0, 0, 1, 0,
  ]);
  const complement = AutoMovieEngineMotionSampling.prepareCubicBezierEasing([
    0, 1, 1, 1,
  ]);
  assert.ok(
    nclose(forward(0.5), 0.125, INVERSION) &&
    nclose(complement(0.5), 0.875, INVERSION) &&
    forward(0) === 0 &&
    forward(1) === 1,
    "the half-parameter ordinate and its complement",
  );

  // 2. A stationary abscissa.
  assert.ok(
    nclose(AutoMovieEngineMotionSampling.prepareCubicBezierEasing([1, 0, 0, 1])(9 / 16), 27 / 32, 1e-3),
    "the inversion through a stationary abscissa",
  );

  // 3. Linear and clamped.
  assert.ok(
    AutoMovieEngineMotionSampling.prepareEase("cubicBezier")(0.25) === 0.25 &&
    AutoMovieEngineMotionSampling.prepareCubicBezierEasing([0, 0, 1, 1])(2) ===
        1,
    "linear without controls, clamped above the upper endpoint",
  );
}

/** Rounding of the Bézier abscissa's inversion, units of progress. */
const INVERSION: number = 1e-6;
