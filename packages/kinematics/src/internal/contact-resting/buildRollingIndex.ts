import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IRollingPlan } from "./IRollingPlan";
import { uniteRollingWindows } from "./uniteRollingWindows";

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
