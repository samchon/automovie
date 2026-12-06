import { AutoMovieEngineMotionFlight } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Pin manoeuvre ownership and the captured film clock of a prepared flight.
 *
 * Scenarios:
 * 1. A straight flight accelerates only on its middle leg. An exact join
 *    takes the following leg's acceleration, and the last instant still moves.
 * 2. Off-window reads hold the nearest pose. Shuffled reads keep the same
 *    poses and rates after the caller changes its input start time.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Reads the prepared flight at and around each leg boundary through the engine entry.
 * @evidence contracts/development/testing.md#independent-expectations Uses constant-speed motion and the middle leg's two-second constant acceleration to derive position, speed and acceleration.
 */
export function test_engine_motion_flight_phase_clock(): void {
  const start: AutoMovieEngineMotionFlight.IStart = {
    position: { x: 1, y: 2, z: 3 },
    heading: 0,
    climb: 0,
    speed: 4,
    time: 3,
  };
  const prepared: ReturnType<typeof AutoMovieEngineMotionFlight.prepare> =
    AutoMovieEngineMotionFlight.prepare({
      start,
      acceleration: 2,
      deceleration: 2,
      legs: [
        { type: "climb", length: 8, angle: 0, speed: 4 },
        { type: "climb", length: 12, angle: 0, speed: 8 },
        { type: "climb", length: 16, angle: 0, speed: 8 },
      ],
    });
  if (!prepared.success) throw new Error(prepared.fix);
  const plan: AutoMovieEngineMotionFlight.IPlan = prepared.value;

  const cases = [
    { time: 2, z: 3, speed: 0, acceleration: 0 },
    { time: 3, z: 3, speed: 4, acceleration: 0 },
    { time: 4.5, z: 9, speed: 4, acceleration: 0 },
    { time: 5, z: 11, speed: 4, acceleration: 2 },
    { time: 6, z: 16, speed: 6, acceleration: 2 },
    { time: 7, z: 23, speed: 8, acceleration: 0 },
    { time: 9, z: 39, speed: 8, acceleration: 0 },
    { time: 10, z: 39, speed: 0, acceleration: 0 },
  ] as const;
  function check(witness: (typeof cases)[number]): void {
    const state: AutoMovieEngineMotionFlight.IState = plan.state(witness.time);
    TestValidator.predicate(
      `position and rate at film second ${witness.time}`,
      nclose(state.frame.transform.position.z, witness.z, 1e-12) &&
        nclose(state.frame.velocity.z, witness.speed, 1e-12) &&
        nclose(state.frame.acceleration.z, witness.acceleration, 1e-12) &&
        nclose(state.speed, witness.speed, 1e-12),
    );
  }
  for (const witness of cases) check(witness);
  start.time = 100;
  for (const index of [7, 4, 1, 6, 0, 5, 3, 2]) check(cases[index]!);
}
