import { AutoMovieEngineMotionVehicle } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * `AutoMovieEngineMotionVehicle.prepareTracked` gives each belt the speed of the
 * ground under it, `v ∓ ω track / 2`, scaled by `1 / (1 − slip)`.
 *
 * Scenarios:
 *
 * 1. Straight ahead at 4 m/s both belts run at 4 m/s, and in reverse at −4 m/s.
 * 2. On a 10 m left bend at 5 m/s with a 2 m track the left belt runs at 4.5 m/s
 *    and the right at 5.5 m/s, their mean the speed and their difference over
 *    the track the yaw rate `v κ`; a right bend swaps them.
 * 3. Turning in place at 30 °/s with a 2 m track the belts run at ∓π/6 m/s,
 *    opposite, and `yaw` is not read while the hull moves.
 * 4. A slip of 0.2 runs both belts 1.25 times faster than the ground they lay.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads belt speeds through the public owner on a straight, both bends, a turn in place and a slipping run; a wrong side, sign, track factor or slip scale is caught.
 * @evidence contracts/development/testing.md#independent-expectations Each expectation is worked by hand from the rigid hull's yaw rate and the belts' offsets.
 * @evidence contracts/development/common.md#meaningful-documentation Names the curves, speeds and slip checked.
 */
export function test_engine_motion_vehicle_tracked(): void {
  const findings: string[] = [];
  const read = AutoMovieEngineMotionVehicle.prepareTracked({ track: 2 });
  const readWithSlip = AutoMovieEngineMotionVehicle.prepareTracked({
    track: 2,
    slip: 0.2,
  });
  function belts(
    got: AutoMovieEngineMotionVehicle.IBelts,
    left: number,
    right: number,
    what: string,
  ): void {
    if (!nclose(got.left, left, 1e-12) || !nclose(got.right, right, 1e-12))
      findings.push(`${what}: ${got.left}, ${got.right}, not ${left}, ${right}`);
  }

  // 1. Straight.
  belts(read({ curvature: 0, speed: 4 }), 4, 4, "straight");
  belts(read({ curvature: 0, speed: -4 }), -4, -4, "reverse");

  // 2. Bends.
  belts(read({ curvature: 0.1, speed: 5 }), 4.5, 5.5, "left bend");
  belts(read({ curvature: -0.1, speed: 5 }), 5.5, 4.5, "right bend");

  // 3. In place.
  belts(
    read({ curvature: 0, speed: 0, yaw: 30 }),
    -Math.PI / 6,
    Math.PI / 6,
    "in place",
  );
  belts(
    read({ curvature: 0.1, speed: 5, yaw: 90 }),
    4.5,
    5.5,
    "yaw unread while moving",
  );

  // 4. Slip.
  belts(
    readWithSlip({ curvature: 0.1, speed: 5 }),
    4.5 * 1.25,
    5.5 * 1.25,
    "slip",
  );

  TestValidator.equals("tracked findings", findings, []);
}
