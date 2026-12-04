import { AutoMovieEngineMotionProfile } from "@automovie/engine";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Pins synchronized arrival and the moving boundary of Ruckig's dynamic-DOF case.
 *
 * Scenarios:
 *
 * 1. Three unit-limited joints starting at film second 5 arrive at 9.
 * 2. The reversing middle joint ends with positive velocity.
 * 3. A straight-line transfer keeps its signed displacement ratio at mid-flight.
 * 4. A positive arrival rate forces the middle joint below its destination before arrival.
 */
export function test_engine_motion_profile_transfer(): void {
  const joint = (from: number, to: number, rate = 0): AutoMovieEngineMotionProfile.ITransferJoint => ({
    from: { value: from, rate: 0, acceleration: 0 },
    to: { value: to, rate, acceleration: 0 },
    rate: 1,
    acceleration: 1,
    jerk: 1,
  });
  const straight = AutoMovieEngineMotionProfile.transfer({
    start: 5,
    synchronize: "phase",
    joints: [joint(0, 1), joint(1, -1)],
  });
  if (!straight.success) throw new Error(straight.fix);
  const first = straight.value.at(0)(6);
  const second = straight.value.at(1)(6);
  if (!nclose(second.value - 1, -2 * first.value, 1e-9))
    throw new Error("The two joints left their straight path.");
  const reference = AutoMovieEngineMotionProfile.transfer({
    start: 5,
    joints: [joint(0, 1), joint(-2, -3, 0.3), joint(0, 2)],
  });
  if (!reference.success) throw new Error(reference.fix);
  if (!nclose(reference.value.end, 9, 1e-9) ||
      reference.value.arrivals.some((arrival) => !nclose(arrival, 9, 1e-9)))
    throw new Error("The Ruckig reference joints must arrive at film second 9.");
  const middle = reference.value.at(1)(9);
  if (!nclose(middle.value, -3, 1e-9) || !nclose(middle.rate, 0.3, 1e-9))
    throw new Error("The middle joint must arrive moving at +0.3.");
  const approaching = reference.value.at(1)(8.999);
  if (Math.abs(approaching.rate - 0.3) > 0.000001 || approaching.value >= -3)
    throw new Error("The middle joint must approach its endpoint from below.");
  const bounded = AutoMovieEngineMotionProfile.transfer({
    start: 5,
    joints: [{ ...joint(-2, -3, 0.3), minimum: -3 }],
  });
  if (bounded.success || bounded.type !== "bounds" || bounded.value >= -3)
    throw new Error("The lower bound must reject the excursion before arrival.");
}
