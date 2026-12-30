import type { IAutoMovieMotionInterval } from "@automovie/interface";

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
 * Order the windows of each coordinate once. A lead includes both endpoints,
 * but adjacent written windows must leave their common instant free.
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
  for (const table of [leads, writtenMap])
    for (const coordinates of table.values())
      for (const windows of coordinates.values())
        if (windows.length > 1) uniteRollingWindows(windows, table === leads);
  return { leads, written: writtenMap };
}

/** Keep the union in place. Isolated instants can lead, but cannot be written. */
export function uniteRollingWindows(windows: IAutoMovieMotionInterval[], closed: boolean): void {
  let ordered = true;
  for (let index = 0; index < windows.length; ++index) {
    const { start, end } = windows[index]!;
    if (index && windows[index - 1]!.start > start) ordered = false;
    windows[index] = { start, end };
  }
  if (!ordered) windows.sort((a, b) => a.start - b.start);
  let length = 0;
  for (const current of windows) {
    if (current.start > current.end || (!closed && current.start === current.end)) continue;
    const last = windows[length - 1];
    if (!last || last.end < current.start || (!closed && last.end === current.start))
      windows[length++] = current;
    else if (last.end < current.end)
      windows[length - 1] = { start: last.start, end: current.end };
  }
  windows.length = length;
}
