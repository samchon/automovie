import type {
  IAutoMovieSweepSurface,
  IAutoMovieSweepVolume,
} from "@automovie/interface";

import { prepareSweepVolumeGrid } from "./prepareSweepVolumeGrid";

/** Measure the volume between the end sections of a sweep in cubic metres to a permitted share of it. */
export function measureSweepVolume(
  surface: IAutoMovieSweepSurface,
  deviation: number,
): IAutoMovieSweepVolume {
  const { volume, difference } = prepareSweepVolumeGrid(surface, deviation);
  return { volume, difference };
}
