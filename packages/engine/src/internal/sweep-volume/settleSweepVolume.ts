import { settleVolumeFromUnitTrial } from "./settleVolumeFromUnitTrial";

/** Estimate the scale that brings a posed sweep to its rest volume. */
export function settleSweepVolume(
  target: number,
  volume: (factor: number) => number,
): number {
  return settleVolumeFromUnitTrial(target, volume(1), volume);
}
