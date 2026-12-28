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
