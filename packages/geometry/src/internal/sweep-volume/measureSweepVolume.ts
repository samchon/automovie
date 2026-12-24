import type {
  IAutoMovieSweepSurface,
  IAutoMovieSweepVolume,
} from "@automovie/interface";

import { SWEEP_VOLUME_DIRECTIONS } from "./SWEEP_VOLUME_DIRECTIONS";
import { SWEEP_VOLUME_STEPS } from "./SWEEP_VOLUME_STEPS";
import { measureSweepVolumeChanges } from "./measureSweepVolumeChanges";
import { momentSweepSections } from "./momentSweepSections";
import { readSweepVolumeScales } from "./readSweepVolumeScales";
import { sumSweepVolume } from "./sumSweepVolume";

/** Measure sweep volume in cubic metres between end sections, on the standard grid and on one half as fine. */
export function measureSweepVolume(
  surface: IAutoMovieSweepSurface,
): IAutoMovieSweepVolume {
  const volume: number = on(SWEEP_VOLUME_STEPS, SWEEP_VOLUME_DIRECTIONS);
  return {
    volume,
    difference: Math.abs(
      volume - on(SWEEP_VOLUME_STEPS / 2, SWEEP_VOLUME_DIRECTIONS / 2),
    ),
  };

  function on(steps: number, directions: number): number {
    const scales: Float64Array = new Float64Array(steps);
    readSweepVolumeScales((u: number): number => surface.scale(u), scales);
    return sumSweepVolume(
      momentSweepSections(surface, steps, directions),
      scales,
      measureSweepVolumeChanges(surface, steps),
    );
  }
}
