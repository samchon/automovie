import type { IAutoMovieMotionTrajectory as Trajectory } from "@automovie/interface";

import type { IRoute } from "./IRoute";

// WPILib ad171d1e, wpimath trajectory/TrapezoidProfile.hpp:237-274,
// TrapezoidProfileTest.cpp:61-148. Eliminate the two ramp distances
// with v² - u² = 2as, allowing different authored braking and drive limits.
export function routeProfile(
  source: Trajectory.ITrajectory, length: number, initial: number, final: number,
): IRoute.IProfile | null {
  const { acceleration: a, deceleration: b } = source;
  // As in buildMotionTrajectoryLegs, speed marks bound each stretch.
  // Only a stop-to-stop stretch borrows the unmarked cruising speed.
  const cruise = source.speeds && (initial || final)
    ? Math.max(initial, final)
    : source.cruise;
  if (!(initial >= 0 &&
    final >= 0 &&
    Math.max(initial, final) <= cruise))
    return null;
  if (initial === cruise && final === cruise)
    return { type: "profile", initial, final, peak: cruise, ramp: 0, brake: 0 };
  if ((initial < cruise && !a) || (final < cruise && !b)) return null;
  const up: number = initial < cruise ? 1 / a! : 0;
  const down: number = final < cruise ? 1 / b! : 0;
  const limit: number = Math.sqrt(
    (2 * length + initial * initial * up + final * final * down) / (up + down),
  );
  const peak: number = Math.min(cruise, limit);
  if (!(peak > 0 && peak >= initial && peak >= final)) return null;
  return {
    type: "profile",
    initial,
    final,
    peak,
    ramp: (peak - initial) * up,
    brake: (peak - final) * down,
  };
}
