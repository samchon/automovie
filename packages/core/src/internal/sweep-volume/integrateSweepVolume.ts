import { sumSweepVolume } from "./sumSweepVolume";
import { writeSweepVolumeChanges } from "./writeSweepVolumeChanges";

/** Integrate cubic metres from section moments, scales and frames. */
export function integrateSweepVolume(
  moments: Float64Array,
  scales: Float64Array,
  frames: Float64Array,
): number {
  const changes: Float64Array = new Float64Array(3 * scales.length);
  writeSweepVolumeChanges(frames, changes);
  return sumSweepVolume(moments, scales, changes);
}
