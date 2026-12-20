import type {
  IAutoMovieAngleRange,
  IAutoMovieAxisFrame,
} from "@automovie/interface";

import type { IInterval } from "./IInterval";
import { SWING_TWIST_REACH_MARGIN } from "./SWING_TWIST_REACH_MARGIN";

/*
 * The rig angles within `[from, to]` whose clinical reading (`sign * rig +
 * neutral`) has a full-turn alias inside the interval: one rig interval and its
 * full-turn aliases, each widened by the margin.
 */
export function admitted(
  range: IAutoMovieAngleRange,
  frame: IAutoMovieAxisFrame | undefined,
  from: number,
  to: number,
): IInterval[] {
  const sign: number = frame?.sign ?? 1;
  const neutral: number = frame?.neutral ?? 0;
  const width: number = range.max - range.min + 2 * SWING_TWIST_REACH_MARGIN;
  if (width >= 360) return [{ low: from, high: to }];
  // Reduce before subtraction so even a large clinical neutral leaves a
  // bounded turn index and the interval keeps its authored width.
  const first: number = sign === 1 ? range.min : range.max;
  const low: number =
    ((first % 360) - (neutral % 360)) * sign - SWING_TWIST_REACH_MARGIN;
  const high: number = low + width;
  const out: IInterval[] = [];
  for (
    let turn: number = Math.ceil((from - high) / 360);
    low + 360 * turn <= to;
    ++turn
  ) {
    const a: number = Math.max(from, low + 360 * turn);
    const b: number = Math.min(to, high + 360 * turn);
    if (a <= b) out.push({ low: a, high: b });
  }
  return out;
}
