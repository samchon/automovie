import { SETTLE_SWEEP_VOLUME_ROUNDS } from "./SETTLE_SWEEP_VOLUME_ROUNDS";
import { SETTLE_SWEEP_VOLUME_TOLERANCE } from "./SETTLE_SWEEP_VOLUME_TOLERANCE";

/** Continue the secant search after measuring the unit-factor trial. */
export function settleVolumeFromUnitTrial(
  target: number,
  unitVolume: number,
  volume: (factor: number) => number,
): number {
  let a: number = 1;
  let va: number = unitVolume;
  let b: number = Math.sqrt(target / va);
  let vb: number = volume(b);
  for (let round: number = 0; round < SETTLE_SWEEP_VOLUME_ROUNDS; ++round) {
    if (
      Math.abs(vb - target) <= SETTLE_SWEEP_VOLUME_TOLERANCE * target ||
      vb === va
    )
      break;
    const next: number = b + ((target - vb) * (b - a)) / (vb - va);
    a = b;
    va = vb;
    b = Math.max(0.1, next);
    vb = volume(b);
  }
  return b;
}
