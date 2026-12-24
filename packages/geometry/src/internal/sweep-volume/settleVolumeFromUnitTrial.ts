import { bracketedRoot } from "../numeric-search/bracketedSearch/bracketedRoot";
import { SETTLE_SWEEP_VOLUME_ROUNDS } from "./SETTLE_SWEEP_VOLUME_ROUNDS";
import { SETTLE_SWEEP_VOLUME_TOLERANCE } from "./SETTLE_SWEEP_VOLUME_TOLERANCE";

/**
 * Continue the secant search after measuring the unit-factor trial.
 *
 * Where the secant does not settle in its rounds, the target is bracketed by
 * doubling or halving the factor and searched there. The last trial is the
 * returned factor. A volume that no factor reaches is refused.
 */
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
    if (settled(vb)) return b;
    if (vb === va) break;
    const next: number = b + ((target - vb) * (b - a)) / (vb - va);
    a = b;
    va = vb;
    b = next > 0 ? next : b / 2;
    vb = volume(b);
  }
  if (settled(vb)) return b;

  let low: number = 1;
  let high: number = 1;
  for (let reached: number = unitVolume; reached > target; ) {
    high = low;
    low /= 2;
    reached = beyond(low, reached, -1);
  }
  for (let reached: number = unitVolume; reached < target; ) {
    low = high;
    high *= 2;
    reached = beyond(high, reached, 1);
  }
  const found: number = bracketedRoot(
    (factor: number): number => {
      const v: number = volume(factor);
      return settled(v) ? 0 : v - target;
    },
    low,
    high,
    4 * Number.EPSILON * low,
    1024,
  );
  const last: number = volume(found);
  if (!settled(last)) throw unreachable(last);
  return found;

  function settled(v: number): boolean {
    return Math.abs(v - target) <= SETTLE_SWEEP_VOLUME_TOLERANCE * target;
  }

  /** The volume at a factor, which must lie past the volume before it. */
  function beyond(factor: number, before: number, way: 1 | -1): number {
    const v: number = volume(factor);
    if ((v - before) * way > 0) return v;
    throw unreachable(before);
  }

  function unreachable(nearest: number): RangeError {
    return new RangeError(
      `No scale of its joints keeps the volume of the posed sweep: it reaches ${nearest} m3 of ${target} m3 at rest`,
    );
  }
}
