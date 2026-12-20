import type { IPathKnot } from "./IPathKnot";
import type { IPathTiming } from "./IPathTiming";
import type { ISpeedStage } from "./ISpeedStage";
import type { ITimed } from "./ITimed";
import type { ITimingFailure } from "./ITimingFailure";
import { pathSeconds } from "./pathSeconds";
import { speedStage } from "./speedStage";

/**
 * Backward controllability followed by two monotone forward passes.
 * TOPP-RA 8a2a9252 python/toppra/algorithm/reachabilitybased/
 * reachability_algorithm.py:166–238,291–354 and desired_duration_algorithm.py:109–140.
 * Boundary cases follow tests/tests/retime/test_correct_velocity.py:27–64.
 * Inputs are immutable for the lifetime of this preparation.
 */
export function preparePathTiming(
  knots: readonly IPathKnot[],
  start: number,
  end: number,
): ITimed<IPathTiming> | ITimingFailure {
  const last: number = knots.length - 1;
  if (last < 1 || !(start >= 0 && end >= 0 && Number.isFinite(start + end)))
    return { success: false, type: "input", index: -1 };
  for (let index: number = 0; index <= last; index++) {
    const { position, minimum, maximum, limits } = knots[index];
    if (!(Number.isFinite(position) && minimum >= 0 && maximum >= minimum &&
      Number.isFinite(maximum))) return { success: false, type: "input", index };
    if (!Number.isFinite(maximum * maximum) || (minimum > 0 && minimum * minimum === 0))
      return { success: false, type: "uncertain", index };
    for (const row of limits)
      if (!(row.minimum <= row.maximum &&
        [row.minimum, row.maximum, row.tangent, row.curvature].every(Number.isFinite)))
        return { success: false, type: "input", index };
  }
  if (end < knots[last].minimum || end > knots[last].maximum)
    return { success: false, type: "timing", index: last };
  if ((start > 0 && start * start === 0) || (end > 0 && end * end === 0))
    return { success: false, type: "uncertain", index: -1 };
  const stages: ISpeedStage[] = new Array<ISpeedStage>(last);
  let low: number = end * end;
  let high: number = low;
  for (let i: number = last - 1; i >= 0; i--) {
    const result: ITimed<ISpeedStage> | ITimingFailure =
      speedStage(knots[i], knots[i + 1], low, high, i);
    if (!result.success) return result;
    stages[i] = result.value;
    low = result.value.low;
    high = result.value.high;
  }
  const initial: number = start * start;
  if (initial < low || initial > high)
    return { success: false, type: "timing", index: 0 };
  const fast: number[] = [initial];
  const slow: number[] = [initial];
  for (let i: number = 0; i < last; i++) {
    const stage: ISpeedStage = stages[i];
    let fastest: number = Infinity;
    let slowest: number = 0;
    for (const line of stage.upper)
      fastest = Math.min(fastest, line.slope * fast[i] + line.offset);
    for (const line of stage.lower)
      slowest = Math.max(slowest, line.slope * slow[i] + line.offset);
    if (!(slowest <= fastest && Number.isFinite(fastest)))
      return { success: false, type: "uncertain", index: i };
    fast.push(fastest);
    slow.push(slowest);
  }
  if (fast[last] !== end * end || slow[last] !== end * end)
    return { success: false, type: "uncertain", index: last };
  const minimum: number = pathSeconds(knots, fast);
  const maximum: number = pathSeconds(knots, slow);
  if (minimum === Infinity) return { success: false, type: "timing", index: -1 };
  if (!(minimum > 0 && maximum >= minimum))
    return { success: false, type: "uncertain", index: -1 };
  return { success: true, value: { knots, fast, slow, minimum, maximum } };
}
