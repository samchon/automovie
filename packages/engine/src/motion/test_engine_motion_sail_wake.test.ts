import { AutoMovieEngineMotionSail } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pins the hull-relative elevation stamp, its symmetry and its low-speed fade.
 *
 * Scenarios:
 * 1. A point ahead of the wedge reads the bow and shoulder Gaussians.
 * 2. Opposite lateral offsets have equal elevations astern.
 * 3. At the source's 0.4 m/s fade boundary no wave remains.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Uses the public wake preparation and reads points ahead, astern and at the fade threshold.
 * @evidence contracts/development/testing.md#independent-expectations The pinned shader places the crest 0.2 beams beyond the stem and the trough 0.7 beams ahead of midships. The fixed length gives a one-metre beam.
 * @evidence contracts/development/common.md#meaningful-documentation Names the source geometry and fade boundary exercised by the test.
 */
export function test_engine_motion_sail_wake(): void {
  const wake: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMotionSail.prepareWake({
      speed: 5,
      length: 3.8,
      height: 1.45,
    });
  const bow: IAutoMovieVector3 = { x: 0, y: 0, z: 2.4 };
  const expected: number =
    1.45 * Math.exp(-((0.3 / 0.85) ** 2)) -
    0.55 * Math.exp(-((1.7 / 1.5) ** 2));
  TestValidator.predicate(
    "bow and shoulder",
    nclose(wake(bow), expected, 1e-12),
  );
  const side: number = wake({ x: 1.5, y: 0, z: -3 });
  TestValidator.predicate("wake rises or falls astern", Math.abs(side) > 1e-6);
  TestValidator.predicate(
    "lateral reflection",
    nclose(side, wake({ x: -1.5, y: 0, z: -3 }), 1e-12),
  );
  const calm: (point: IAutoMovieVector3) => number =
    AutoMovieEngineMotionSail.prepareWake({
      speed: 0.4,
      length: 3.8,
      height: 1.45,
    });
  TestValidator.equals("fade threshold", calm(bow), 0);
}
