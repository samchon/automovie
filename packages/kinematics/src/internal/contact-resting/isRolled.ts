import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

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
    const lead = windowAt(leadIntervals, second, true);
    if (!lead || second > lead.end) return false;
    const written = windowAt(writtenIntervals, second, false);
    return written !== undefined && (second < written.end ||
      (second === written.end && second === schedule.seconds[staging.bodies[body]!.to]!));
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

/** Last window that has begun, using the open start for written turns. */
function windowAt(
  windows: readonly IAutoMovieMotionInterval[],
  second: number,
  closed: boolean,
): IAutoMovieMotionInterval | undefined {
  let first = 0;
  let last = windows.length;
  while (first < last) {
    const middle = Math.floor((first + last) / 2);
    const start = windows[middle]!.start;
    if (start < second || (closed && start === second)) first = middle + 1;
    else last = middle;
  }
  return first ? windows[first - 1] : undefined;
}
