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
  if (
    !Number.isFinite(duration) || duration <= 0 ||
    (deadline !== undefined && !(deadline >= 0 && Number.isFinite(deadline)))
  ) return { success: false, type: "input", index: -1 };
  if (duration < minimum || duration > maximum)
    return { success: false, type: "timing", index: -1 };
  let lower: number = duration === minimum ? 1 : 0;
  let upper: number = duration === maximum ? lower : 1;
  const squares: number[] = new Array<number>(knots.length);
  function interpolate(weight: number): void {
    for (let i: number = 0; i < squares.length; i++)
      squares[i] = weight === 1
        ? fast[i]
        : slow[i] + weight * (fast[i] - slow[i]);
  }
  while (lower !== upper) {
    const middle: number = (lower + upper) / 2;
    if (middle === lower || middle === upper) break;
    interpolate(middle);
    const seconds: number = pathSeconds(knots, squares);
    if (!Number.isFinite(seconds))
      return { success: false, type: "uncertain", index: -1 };
    if (seconds >= duration) lower = middle;
    if (seconds <= duration) upper = middle;
  }
  interpolate(lower);
  const times: number[] = [];
  const speeds: number[] = [];
  const accelerations: number[] = [];
  const achieved: number = pathSeconds(knots, squares, times, speeds);
  if (!(Number.isFinite(achieved) && achieved >= duration))
    return { success: false, type: "uncertain", index: -1 };
  if (deadline !== undefined && achieved > deadline)
    return { success: false, type: "deadline", index: knots.length - 1 };
  if (request.exact && achieved !== duration)
    return { success: false, type: "uncertain", index: knots.length - 1 };
  for (const [index, time] of pins ?? []) {
    if (!Number.isInteger(index) || index < 0 || index >= times.length || !Number.isFinite(time))
      return { success: false, type: "input", index };
    if (time !== times[index]) return { success: false, type: "uncertain", index };
  }
  for (let i: number = 0; i < knots.length; i++) {
    if (!(speeds[i] >= knots[i].minimum && speeds[i] <= knots[i].maximum))
      return { success: false, type: "uncertain", index: i };
    if (i === 0) continue;
    const u: number = (squares[i] - squares[i - 1]) /
      (2 * (knots[i].position - knots[i - 1].position));
    if (!Number.isFinite(u)) return { success: false, type: "uncertain", index: i };
    for (let j: number = i - 1; j <= i; j++)
      for (const row of knots[j].limits) {
        const actual: number = row.tangent * u + row.curvature * squares[j];
        if (!(actual >= row.minimum && actual <= row.maximum))
          return { success: false, type: "uncertain", index: j };
      }
    accelerations.push(u);
  }
  return {
    success: true,
    value: {
      duration: achieved, times, speeds, accelerations, bracket: [lower, upper],
    },
  };
}
