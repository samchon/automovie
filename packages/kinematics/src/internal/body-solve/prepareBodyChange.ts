import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryCurveInterpolationOperations as Curve,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";

import type { IBodyMoment } from "./IBodyMoment";

/** The trials that one solve may spend. */
const BUDGET: number = 200;
/** Share of a limit that an instant may miss, so that those between two of them still keep it. */
const MARGIN: number = 0.5;

/**
 * Prepare the least change over time that keeps every limit of a performance.
 *
 * The change is solved at its keys and runs between them on a monotone cubic.
 * It is weighed over time with the time constant of the body as an inverted
 * pendulum of leg length, the pace at which weight can be shifted: a change
 * costs its size and, over that time, its rate. Keys stand at the events. An
 * instant between them that still misses a limit becomes a key of the next solve,
 * which starts from the curve found so far.
 *
 * Inserting the worst instant and solving again follows the exchange method for
 * semi-infinite programs (Hettich and Kortanek, SIAM Review 35, 1993).
 *
 * @param props.moments The instants to keep, increasing in time. Both sides of a
 *   jump may share one time.
 * @param props.miss How far a moment misses its limits under a change, one where
 *   it stops being acceptable.
 * @returns The curve. Where no change keeps every limit it is the one that misses
 *   them least.
 */
export function prepareBodyChange(props: {
  readonly body: Solve.IArticulatedBody;
  readonly stride: number;
  readonly moments: readonly IBodyMoment[];
  miss(moment: IBodyMoment, change: Float64Array, rate: Float64Array): number;
}): ReturnType<typeof Curve.prepareMonotonePath> {
  const { body, stride, moments, miss } = props;
  const { count } = body;
  const change: Float64Array = new Float64Array(count);
  const rate: Float64Array = new Float64Array(count);
  const pace: number = Math.sqrt(stride / V.length(Gravity.down()));
  const keyed = new Set<number>(moments.flatMap(({ time, event }) => event ? [time] : []));
  if (!keyed.size) for (const { time } of [moments[0]!, moments[moments.length - 1]!]) keyed.add(time);
  let curve: ReturnType<typeof Curve.prepareMonotonePath> | null = null;
  for (;;) {
    const times: number[] = [...keyed].sort((a, b) => a - b);
    const start: Float64Array = new Float64Array(times.length * count);
    if (curve) for (const [k, time] of times.entries()) {
      curve(time, change, rate);
      start.set(change, k * count);
    }
    const { point, termination } = solve(times, start);
    curve = Curve.prepareMonotonePath(times, point, count);
    if (termination !== "solved") return curve;
    // The worst instant that each span between two keys still misses.
    const worst = new Map<number, { time: number; miss: number }>();
    let span: number = 0;
    for (const moment of moments) {
      while (span + 1 < times.length && times[span + 1]! <= moment.time) ++span;
      if (keyed.has(moment.time)) continue;
      curve(moment.time, change, rate);
      const missed: number = miss(moment, change, rate);
      if (missed > Math.max(MARGIN, worst.get(span)?.miss ?? 0)) worst.set(span, { time: moment.time, miss: missed });
    }
    if (!worst.size) return curve;
    for (const { time } of worst.values()) keyed.add(time);
  }

  function solve(times: readonly number[], start: Float64Array): Solve.IConstrainedOutcome {
    const blocks = new Map(times.map((time, k) => [time, k]));
    const rows = moments.flatMap((moment) => {
      const block: number | undefined = blocks.get(moment.time);
      return block === undefined ? [] : [{ block, ...moment.rows }];
    });
    // A key stands for the time halfway to its neighbours.
    const reach: number[] = times.map((time, k) =>
      ((times[k + 1] ?? time) - (times[k - 1] ?? time)) / (2 * pace) || 1);
    const most: number = Math.max(...reach);
    const links: Solve.IConstrainedGroup[] = times.slice(1).map((time, k) => {
      const weight: number = Math.sqrt(pace / (time - times[k]!) / most);
      const slopes: Float64Array = new Float64Array(count * 2 * count);
      for (let i: number = 0; i < count; ++i) {
        slopes[i * 2 * count + i] = -weight;
        slopes[i * 2 * count + count + i] = weight;
      }
      return { blocks: [k, k + 1], kinds: new Uint8Array(count).fill(Solve.ConstrainedRow.preferred),
        values: new Float64Array(count), slopes };
    });
    const problem: Solve.IConstrainedProblem = {
      sizes: times.map(() => count), weights: reach.map((value) => value / most),
      groups: [...rows.map(({ group, block }) => ({ ...group, blocks: [block] })), ...links],
      read(point) {
        for (const { block, read } of rows) read(point, block * count);
        for (const { blocks: [a, b], values, slopes } of links) {
          const weight: number = slopes[count]!;
          for (let i: number = 0; i < count; ++i)
            values[i] = weight * (point[b! * count + i]! - point[a! * count + i]!);
        }
      },
      slope() {
        for (const { slope } of rows) slope();
      },
    };
    return Solve.prepareConstrainedDescent(problem)(start, BUDGET);
  }
}
