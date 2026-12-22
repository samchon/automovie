import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IPathProfile } from "./IPathProfile";
import type { IPathRequest } from "./IPathRequest";
import type { IPathTiming } from "./IPathTiming";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";
import { pathSeconds } from "./pathSeconds";

/**
 * Interpolate squared speeds, preserving the common linear constraints.
 *
 * TOPP-RA 8a2a9252 python/toppra/algorithm/reachabilitybased/
 * desired_duration_algorithm.py:153–181 and tests/tests/retime/
 * test_desired_duration_algorithm.py:31–58. Stop at equality or adjacent
 * binary64 weights. Return the slower neighbor only if its achieved times
 * and the reconstructed accelerations pass all hard requirements.
 */
export function realizePathTiming(
  timing: IPathTiming,
  request: IPathRequest = {},
): ITimed<IPathProfile> | ITimingFailure {
  const { knots, minimum, maximum, fast, slow } = timing;
  const { duration = minimum, deadline, pins } = request;
  if (duration <= 0 || (deadline !== undefined && deadline < 0))
    return { success: false, type: "input", index: -1 };
  if (duration < minimum || duration > maximum)
    return { success: false, type: "timing", index: -1 };
  let lower: number = duration === minimum ? 1 : 0;
  let upper: number = duration === maximum ? lower : 1;
  const count: number = knots.length;
  // Fuse squared-speed interpolation with pathSeconds in scalar registers
  // during bisection so the squares array is populated only once at convergence.
  function interpolatedSeconds(weight: number): number | null {
    let elapsed: number = 0;
    const sq0: number = weight === 1 ? fast[0]! : slow[0]! + weight * (fast[0]! - slow[0]!);
    if (sq0 < 0) return null;
    let previous: number = Math.sqrt(sq0);
    for (let i: number = 1; i < count; i++) {
      const sq: number = weight === 1 ? fast[i]! : slow[i]! + weight * (fast[i]! - slow[i]!);
      if (sq < 0) return null;
      const speed: number = Math.sqrt(sq);
      if (previous + speed === 0) return null;
      const next: number = elapsed +
        2 * (knots[i]!.position - knots[i - 1]!.position) / (previous + speed);
      // Reject non-advancing or binary64-overflowing bisection interval time.
      if (next <= elapsed || Math3.overflowsBinary64(next)) return null;
      elapsed = next;
      previous = speed;
    }
    return elapsed;
  }
  while (lower !== upper) {
    const middle: number = (lower + upper) / 2;
    if (middle === lower || middle === upper) break;
    const seconds: number | null = interpolatedSeconds(middle);
    if (seconds === null)
      return { success: false, type: "uncertain", index: -1 };
    if (seconds >= duration) lower = middle;
    if (seconds <= duration) upper = middle;
  }
  const squares: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; i++)
    squares[i] = lower === 1
      ? fast[i]!
      : slow[i]! + lower * (fast[i]! - slow[i]!);
  const times: number[] = new Array<number>(count);
  const speeds: number[] = new Array<number>(count);
  const accelerations: number[] = new Array<number>(count - 1);
  const achieved: number = pathSeconds(knots, squares, times, speeds);
  // Reject overflow or shortfall in reconstructed profile duration.
  if (Math3.overflowsBinary64(achieved) || achieved < duration)
    return { success: false, type: "uncertain", index: -1 };
  if (deadline !== undefined && achieved > deadline)
    return { success: false, type: "deadline", index: count - 1 };
  if (request.exact && achieved !== duration)
    return { success: false, type: "uncertain", index: count - 1 };
  for (const [index, time] of pins ?? []) {
    if (!Number.isInteger(index) || index < 0 || index >= times.length)
      return { success: false, type: "input", index };
    if (time !== times[index]) return { success: false, type: "uncertain", index };
  }
  for (let i: number = 0; i < count; i++) {
    const knot = knots[i]!;
    if (speeds[i]! < knot.minimum || speeds[i]! > knot.maximum)
      return { success: false, type: "uncertain", index: i };
    if (i === 0) continue;
    const u: number = (squares[i]! - squares[i - 1]!) /
      (2 * (knot.position - knots[i - 1]!.position));
    // Reject binary64 overflow in reconstructed path acceleration.
    if (Math3.overflowsBinary64(u)) return { success: false, type: "uncertain", index: i };
    for (let j: number = i - 1; j <= i; j++)
      for (const row of knots[j]!.limits) {
        const actual: number = row.tangent * u + row.curvature * squares[j]!;
        if (actual < row.minimum || actual > row.maximum)
          return { success: false, type: "uncertain", index: j };
      }
    accelerations[i - 1] = u;
  }
  return {
    success: true,
    value: {
      duration: achieved, times, speeds, accelerations, bracket: [lower, upper],
    },
  };
}
