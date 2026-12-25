import type { IAutoMovieSweepSurface } from "@automovie/interface";

import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { ISweepVolumeGrid } from "./ISweepVolumeGrid";
import { measureSweepVolumeChanges } from "./measureSweepVolumeChanges";
import { momentSweepSections } from "./momentSweepSections";
import { readSweepVolumeScales } from "./readSweepVolumeScales";
import { sumSweepVolume } from "./sumSweepVolume";

/**
 * Divide a sweep until halving its grid moves the volume by no more than a share of it.
 *
 * The first grid has one step for each place that the sweep states along itself and one
 * direction in each quarter turn. Both are doubled together.
 *
 * @param deviation Permitted share of the volume, above 0.
 */
export function prepareSweepVolumeGrid(
  surface: IAutoMovieSweepSurface,
  deviation: number,
): ISweepVolumeGrid {
  if (!Number.isFinite(deviation) || !(deviation > 0))
    throw new RangeError("A volume needs a permitted deviation above 0");
  const { spine, stations, scale = [] } = surface.sweep;
  let coarse: ISweepVolumeGrid = on(spine.points.length + stations.length + scale.length, 4, NaN);
  for (;;) {
    const fine: ISweepVolumeGrid = on(2 * coarse.steps, 2 * coarse.directions, coarse.volume);
    const permitted: number = Math.max(
      deviation * Math.abs(fine.volume),
      roundingBound(fine.steps + fine.directions, fine.volume),
    );
    if (!(fine.difference > permitted)) return fine;
    coarse = fine;
  }

  function on(steps: number, directions: number, before: number): ISweepVolumeGrid {
    const moments: Float64Array = momentSweepSections(surface, steps, directions);
    const scales: Float64Array = new Float64Array(steps);
    readSweepVolumeScales((u: number): number => surface.scale(u), scales);
    const volume: number = sumSweepVolume(
      moments,
      scales,
      measureSweepVolumeChanges(surface, steps),
    );
    return { steps, directions, moments, volume, difference: Math.abs(volume - before) };
  }
}
