import type { IWaveClock } from "./IWaveClock";

export function prepareWaveClock(
  wavelength: number,
  frequency: number,
  phase: number,
  speed: number,
): IWaveClock {
  const turn: number = 2 * Math.PI;
  const period: number = 1 / Math.abs(frequency);
  const initial: number = phase % 1;
  return {
    speed,
    omega: turn * frequency,
    spatial: (distance: number): number =>
      turn * ((distance % wavelength) / wavelength),
    temporal: (t: number): number =>
      turn * (initial + (t % period) * frequency),
  };
}
