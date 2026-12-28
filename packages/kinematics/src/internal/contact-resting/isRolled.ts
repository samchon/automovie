import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import type { IRollingPlan } from "./IRollingPlan";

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

/**
 * Build request-scoped O(1) lookup tables for rolling lead and written intervals once when the
 * rolling plan is prepared.
 */
export function buildRollingIndex(
  layers: readonly IRollingPlan.ILayer[],
  written: readonly IRollingPlan.IWritten[],
): IRollingPlan.IIndex {
  const leads: Map<number, Map<number, IAutoMovieMotionInterval[]>> = new Map();
  for (const layer of layers) {
    for (const { interval, coordinates } of layer.leads) {
      for (let i = 0; i < coordinates.length; ++i)
        pushInterval(leads, layer.body, coordinates[i]!, interval);
    }
  }
  const writtenMap: Map<number, Map<number, IAutoMovieMotionInterval[]>> = new Map();
  for (const { body, coordinate, interval } of written)
    pushInterval(writtenMap, body, coordinate, interval);
  return { leads, written: writtenMap };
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
  if (rolling.index !== undefined) {
    const writtenIntervals = rolling.index.written.get(body)?.get(coordinate);
    if (writtenIntervals === undefined) return false;
    const leadIntervals = rolling.index.leads.get(body)?.get(coordinate);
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
  let inLead = false;
  for (const layer of rolling.layers) {
    if (layer.body !== body) continue;
    for (const { interval: { start, end }, coordinates } of layer.leads) {
      if (start <= second && second <= end && coordinates.includes(coordinate)) {
        inLead = true;
        break;
      }
    }
    if (inLead) break;
  }
  if (!inLead) return false;
  const last: number = schedule.seconds[staging.bodies[body]!.to]!;
  // A free turn coasts after release, but a target may take it over there.
  for (const one of rolling.written) {
    if (one.body !== body || one.coordinate !== coordinate) continue;
    const { start, end } = one.interval;
    if (start < second && (second < end || (second === end && end === last)))
      return true;
  }
  return false;
}
