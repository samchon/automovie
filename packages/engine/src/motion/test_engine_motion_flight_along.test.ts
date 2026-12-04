import {
  AutoMovieEngineMotionFlight,
  AutoMovieEngineMotionTrajectoryPlanner,
} from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

/** At one gravity of lateral acceleration the lift tilts 45 degrees. */
export function test_engine_motion_flight_along(): void {
  const trajectory = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    cruise: 9.80665,
    startSpeed: 9.80665,
    endSpeed: 9.80665,
    legs: [{ kind: "turn", radius: 9.80665, angle: 90 }],
  });
  if (!trajectory.success) throw new Error(trajectory.reason);
  const flight = AutoMovieEngineMotionFlight.along({ plan: trajectory.plan });
  if (!flight.success) throw new Error(flight.fix);
  const state = flight.value.state(Math.PI / 4);
  assert.ok(
    nclose(state.bank, 45, 1e-10) && nclose(state.load, Math.SQRT2, 1e-10),
    "45 degree bank and diagonal lift",
  );
  const limited = AutoMovieEngineMotionFlight.along({
    plan: trajectory.plan,
    bank: 44,
  });
  assert.deepEqual(
    limited.success ? undefined : limited.type,
    "bank",
    "turn exceeds the bank limit",
  );

  const eased = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    cruise: 9.80665,
    startSpeed: 9.80665,
    endSpeed: 9.80665,
    legs: [
      { kind: "straight", length: 12 },
      { kind: "clothoid", length: 4, curvature: 1 / 9.80665 },
      { kind: "turn", radius: 9.80665, angle: 90 },
    ],
  });
  if (!eased.success) throw new Error(eased.reason);
  const rolling = AutoMovieEngineMotionFlight.along({ plan: eased.plan });
  if (!rolling.success) throw new Error(rolling.fix);
  const entry = eased.plan.easements[0]!;
  const middle = rolling.value.state(
    eased.plan.when(entry.from + entry.span / 2),
  );
  assert.ok(
    nclose(middle.bank, Math.atan(0.5) * 180 / Math.PI, 1e-9) &&
    nclose(middle.load, Math.hypot(1, 0.5), 1e-9),
    "halfway through the clothoid the lateral acceleration is half a gravity",
  );
}
