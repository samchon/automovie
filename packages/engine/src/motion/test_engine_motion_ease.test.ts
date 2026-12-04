import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_motion_ease(): void {
  const linear: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareEase("linear");
  const easeIn: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareEase("easeIn");
  const easeOut: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareEase("easeOut");
  const easeInOut: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareEase("easeInOut");
  const step: (ratio: number) => number =
    AutoMovieEngineMotionSampling.prepareEase("step");

  assert.ok(
    nclose(linear(0.5), 0.5, ROUNDING) &&
    nclose(easeIn(0.5), 0.25, ROUNDING) &&
    nclose(easeOut(0.5), 0.75, ROUNDING),
    "linear, in and out at the middle",
  );
  assert.ok(
    nclose(easeInOut(0.25), 0.125, ROUNDING) &&
    nclose(easeInOut(0.75), 0.875, ROUNDING),
    "in and out",
  );
  assert.ok(step(0.99) === 0 && step(1) === 1, "step");
  assert.ok(linear(-2) === 0 && linear(2) === 1, "clamped");
}

/** Rounding of one polynomial. */
const ROUNDING: number = 1e-12;
