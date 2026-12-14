import type { IAutoMovieSweepSurface } from "@automovie/interface";

import { measureSweepVolumeChanges } from "./measureSweepVolumeChanges";
import { momentSweepSections } from "./momentSweepSections";
import { readSweepVolumeScales } from "./readSweepVolumeScales";
import { sumSweepVolume } from "./sumSweepVolume";

/** Measure sweep volume in cubic metres between end sections. */
export function measureSweepVolume(surface: IAutoMovieSweepSurface): number {
  const moments: Float64Array = momentSweepSections(surface);
  const scales: Float64Array = new Float64Array(moments.length / 3);
  readSweepVolumeScales((u: number): number => surface.scale(u), scales);
  return sumSweepVolume(moments, scales, measureSweepVolumeChanges(surface));
}
