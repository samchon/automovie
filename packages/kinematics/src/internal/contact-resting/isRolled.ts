import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IRollingPlan } from "./IRollingPlan";

/** Per-plan O(1) lookup tables keyed by body -> coordinate -> intervals. */
interface IRollingIndex {
  readonly leads: ReadonlyMap<number, ReadonlyMap<number, readonly IAutoMovieMotionInterval[]>>;
  readonly written: ReadonlyMap<number, ReadonlyMap<number, readonly IAutoMovieMotionInterval[]>>;
}

const ROLLING_INDEX: WeakMap<IRollingPlan, IRollingIndex> = new WeakMap();

function pushInterval(
  table: Map<number, Map<number, IAutoMovieMotionInterval[]>>,
  body: number,
  coordinate: number,
  interval: IAutoMovieMotionInterval,
): void {
  let byCoordinate = table.get(body);
  if (byCoordinate === undefined) {
    byCoordinate = new Map();
    table.set(body, byCoordinate);
  }
  let intervals = byCoordinate.get(coordinate);
  if (intervals === undefined) {
    intervals = [];
    byCoordinate.set(coordinate, intervals);
  }
  intervals.push(interval);
}

function indexOfRolling(rolling: IRollingPlan): IRollingIndex {
  let cached = ROLLING_INDEX.get(rolling);
  if (cached !== undefined) return cached;
  const leads: Map<number, Map<number, IAutoMovieMotionInterval[]>> = new Map();
  for (const layer of rolling.layers) {
    for (const { interval, coordinates } of layer.leads) {
      for (let i = 0; i < coordinates.length; ++i)
        pushInterval(leads, layer.body, coordinates[i]!, interval);
    }
  }
  const written: Map<number, Map<number, IAutoMovieMotionInterval[]>> = new Map();
  for (const { body, coordinate, interval } of rolling.written)
    pushInterval(written, body, coordinate, interval);
  cached = { leads, written };
  ROLLING_INDEX.set(rolling, cached);
  return cached;
}

/**
 * Whether rolling moves a coordinate at a second, so that no pose finds it.
 *
 * Where the first touch begins nothing has rolled yet, and where a statement takes the coordinate
 * over that one counts. So both borders are free, but for the last second of the body.
 */
export function isRolled(
  { staging, schedule, rolling }: Pick<ITimed, "staging" | "schedule" | "rolling">,
  body: number,
  coordinate: number,
  second: number,
): boolean {
  if (rolling.layers.length === 0 || rolling.written.length === 0) return false;
  const index = indexOfRolling(rolling);
  const writtenIntervals = index.written.get(body)?.get(coordinate);
  if (writtenIntervals === undefined) return false;
  const leadIntervals = index.leads.get(body)?.get(coordinate);
  if (leadIntervals === undefined) return false;
  let inLead = false;
  for (let i = 0; i < leadIntervals.length; ++i) {
    const { start, end } = leadIntervals[i]!;
    if (start <= second && second <= end) {
      inLead = true;
      break;
    }
  }
  if (!inLead) return false;
  const last: number = schedule.seconds[staging.bodies[body]!.to]!;
  // A free turn coasts after release, but a target may take it over there.
  for (let i = 0; i < writtenIntervals.length; ++i) {
    const { start, end } = writtenIntervals[i]!;
    if (start < second && (second < end || (second === end && end === last)))
      return true;
  }
  return false;
}
