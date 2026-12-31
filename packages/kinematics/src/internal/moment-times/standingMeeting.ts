import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { joinCovers } from "./joinCovers";

/**
 * Invert a constant gap between departure events. Each reachable contribution
 * is quadratic up to its speed cap and linear afterwards. A single mover must
 * also satisfy its wished time. Two simultaneous wishes can bind in different
 * orders, so retain the monotone inverse in that case.
 *
 * Check a proposed boundary and its neighbour with the original distance law.
 * This keeps a closed deadline and a strict departure distinct even if the
 * rounded algebraic inverse lands on the other side of a switch.
 */
export function standingMeeting(
  goers: readonly AutoMovieKinematicsMeetingTime.IGoer[],
  recedes: number,
  gap: number,
  from: number,
  to: number,
): number {
  const short = (second: number): boolean => joinCovers(goers, second, recedes) < gap;
  const candidate = crossing(goers, recedes, gap, from, to, short);
  if (candidate !== null && candidate >= from && candidate <= to) {
    const below: boolean = candidate === from || (candidate !== to && short(candidate));
    const other: number = adjacent(candidate, below);
    if (below) {
      if (other === to || (other < to && !short(other))) return other;
    } else if (other === from || (other > from && short(other))) return candidate;
  }
  return AutoMovieGeometryMath.bracketedBisection(short, from, to, Number.MIN_VALUE);
}

/** Solve in local seconds, so a late shift of the whole schedule leaves short spans intact. */
function crossing(
  goers: readonly AutoMovieKinematicsMeetingTime.IGoer[],
  recedes: number,
  gap: number,
  from: number,
  to: number,
  short: (second: number) => boolean,
): number | null {
  let low: number = from;
  let high: number = to;
  let wished: number = from;
  for (const { leaves, speed, start, acceleration, braking, wants, detour } of goers) {
    if (leaves >= to) continue;
    if (leaves > from) return null;
    const end: number = Math.min(speed ?? Infinity, recedes);
    const rate = end > start ? acceleration : braking;
    if (rate !== null)
      low = Math.max(low, leaves + Math.abs(end - start) / rate);
    if (wants !== null && gap > 0 && wants.seconds > 0) {
      if (goers.length !== 1) return null;
      wished = Math.max(wished, leaves + (wants.power === 0
        ? wants.seconds
        : wants.seconds * AutoMovieGeometryMath.pow(gap * detour / wants.distance, wants.power)));
    }
    if (speed === null) continue;
    const cap: number = leaves +
      (acceleration === null ? 0 : (speed - start) / acceleration) +
      (braking === null ? 0 : (speed - end) / braking);
    if (cap > low && cap < high) {
      if (short(cap)) low = cap;
      else high = cap;
    }
  }
  if (low >= high) return high;
  let remaining: number = gap;
  let linear: number = 0;
  let quadratic: number = 0;
  for (const { leaves, speed, start, acceleration, braking, detour } of goers) {
    if (leaves >= to) continue;
    const end: number = Math.min(speed ?? Infinity, recedes);
    const gain: number = acceleration === null ? 0 : 1 / acceleration;
    const loss: number = braking === null ? 0 : 1 / braking;
    const span: number = gain + loss;
    if (span === 0 && speed === null) return wished;
    const elapsed: number = low - leaves;
    const cap: number = speed === null ? Infinity : leaves +
      (acceleration === null ? 0 : (speed - start) / acceleration) +
      (braking === null ? 0 : (speed - end) / braking);
    const peak: number = cap <= low ? speed! : (elapsed + start * gain + end * loss) / span;
    const rise: number = peak - start;
    const fall: number = peak - end;
    remaining -= (peak * elapsed - (rise * rise * gain + fall * fall * loss) / 2) / detour;
    linear += peak / detour;
    if (cap > low) quadratic += 0.5 / span / detour;
  }
  if (remaining <= 0) return Math.max(low, wished);
  // The rationalized positive root also works in the limit of a small quadratic term.
  const elapsed: number = quadratic === 0
    ? remaining / linear
    : 2 * remaining / (linear + Math.sqrt(linear * linear + 4 * quadratic * remaining));
  return Math.max(low + elapsed, wished);
}

/** Next representable second toward the upper or lower side of the bracket. */
function adjacent(second: number, up: boolean): number {
  if (second === 0) return up ? Number.MIN_VALUE : -Number.MIN_VALUE;
  const value = Float64Array.of(second);
  const bits = new BigUint64Array(value.buffer);
  bits[0] = bits[0]! + (up === (second > 0) ? 1n : -1n);
  return value[0]!;
}
