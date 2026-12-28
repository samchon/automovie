import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClearanceSolid } from "./IClearanceSolid";

/**
 * Bound the travel along a direction at which a solid may keep a gap from another one.
 *
 * Beyond the greater bound their boxes are farther apart than the gap, and before the lesser
 * one too. Either may be negative.
 *
 * @returns `null` where the boxes keep the gap at any travel.
 */
export function clearanceReach(
  moving: IClearanceSolid, fixed: IClearanceSolid, direction: IAutoMovieVector3, gap: number,
): readonly [low: number, high: number] | null {
  let low: number = -Infinity;
  let high: number = Infinity;

  const ax: number = direction.x;
  const fx: number = fixed.min.x - moving.max.x - gap;
  const lx: number = fixed.max.x - moving.min.x + gap;
  if (ax === 0) {
    if (fx > 0 || lx < 0) return null;
  } else {
    const t0: number = fx / ax;
    const t1: number = lx / ax;
    const lo: number = t0 < t1 ? t0 : t1;
    const hi: number = t0 < t1 ? t1 : t0;
    if (lo > low) low = lo;
    if (hi < high) high = hi;
  }

  const ay: number = direction.y;
  const fy: number = fixed.min.y - moving.max.y - gap;
  const ly: number = fixed.max.y - moving.min.y + gap;
  if (ay === 0) {
    if (fy > 0 || ly < 0) return null;
  } else {
    const t0: number = fy / ay;
    const t1: number = ly / ay;
    const lo: number = t0 < t1 ? t0 : t1;
    const hi: number = t0 < t1 ? t1 : t0;
    if (lo > low) low = lo;
    if (hi < high) high = hi;
  }

  const az: number = direction.z;
  const fz: number = fixed.min.z - moving.max.z - gap;
  const lz: number = fixed.max.z - moving.min.z + gap;
  if (az === 0) {
    if (fz > 0 || lz < 0) return null;
  } else {
    const t0: number = fz / az;
    const t1: number = lz / az;
    const lo: number = t0 < t1 ? t0 : t1;
    const hi: number = t0 < t1 ? t1 : t0;
    if (lo > low) low = lo;
    if (hi < high) high = hi;
  }

  return low > high ? null : [low, high];
}
