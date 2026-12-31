import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ITimingTrack } from "./ITimingTrack";

/**
 * Whether a place may stand still between two parameters of a piece.
 *
 * For a scalar track the derivative is quadratic and its exact minimum decides.
 * For a curved track the squared slope `S(u)` is a non-negative quartic whose minimum on
 * `[from, to]` lies at an endpoint or at a real root of the cubic `S'(u) / 2 = 0` inside
 * `(from, to)`, found directly without recursive subdivision.
 */
export function standsWithin(
  track: ITimingTrack,
  piece: number,
  from: number,
  to: number,
): boolean {
  const at: number = 4 * piece;
  if (!track.along)
    return (
      AutoMovieGeometryCubicPieceOperations.cubicRange(
        track.cubics,
        at,
        from,
        to,
        1,
      ).least <= 0
    );

  const s0: number = track.squares[piece]!;
  const k0: number = track.cubics[at]!;
  const k1: number = track.cubics[at + 1]!;
  const k2: number = track.cubics[at + 2]!;
  const k3: number = track.cubics[at + 3]!;

  const isZero = (u: number): boolean => {
    const val: number = s0 + 2 * u * (k0 + u * (k1 + u * (k2 + u * k3)));
    if (val <= 0) return true;
    const ua: number = Math.abs(u);
    const scale: number =
      Math.abs(s0) +
      2 *
        ua *
        (Math.abs(k0) +
          ua * (Math.abs(k1) + ua * (Math.abs(k2) + ua * Math.abs(k3))));
    return val <= ZERO_ROUNDING * scale;
  };

  if (isZero(from) || isZero(to)) return true;
  if (to <= from) return false;

  // Half-derivative of S(u): h(u) = k0 + 2*k1*u + 3*k2*u^2 + 4*k3*u^3.
  if (k3 === 0) {
    if (k2 === 0) {
      if (k1 !== 0) {
        const u: number = -k0 / (2 * k1);
        if (u > from && u < to && isZero(u)) return true;
      }
      return false;
    }
    const disc: number = k1 * k1 - 3 * k2 * k0;
    if (disc < 0) return false;
    const root: number = Math.sqrt(disc);
    const a: number = 3 * k2;
    const u1: number = (-k1 - root) / a;
    const u2: number = (-k1 + root) / a;
    if (u1 > from && u1 < to && isZero(u1)) return true;
    if (u2 > from && u2 < to && isZero(u2)) return true;
    return false;
  }

  // Split [from, to] by the real roots of h'(u)/2 = 6*k3*u^2 + 3*k2*u + k1 = 0
  // into at most 3 monotone intervals of h(u).
  const pts: number[] = [from];
  const dDisc: number = 9 * k2 * k2 - 24 * k3 * k1;
  if (dDisc >= 0) {
    const root: number = Math.sqrt(dDisc);
    const denom: number = 12 * k3;
    let r1: number = (-3 * k2 - root) / denom;
    let r2: number = (-3 * k2 + root) / denom;
    if (r1 > r2) {
      const tmp: number = r1;
      r1 = r2;
      r2 = tmp;
    }
    if (r1 > from && r1 < to) {
      if (isZero(r1)) return true;
      pts.push(r1);
    }
    if (r2 > from && r2 < to && r2 !== r1) {
      if (isZero(r2)) return true;
      pts.push(r2);
    }
  }
  pts.push(to);

  const evalH = (u: number): number =>
    k0 + u * (2 * k1 + u * (3 * k2 + u * 4 * k3));
  const evalHp = (u: number): number =>
    2 * k1 + u * (6 * k2 + u * 12 * k3);

  for (let i: number = 0; i < pts.length - 1; ++i) {
    const a: number = pts[i]!;
    const b: number = pts[i + 1]!;
    const ha: number = evalH(a);
    const hb: number = evalH(b);
    // Only a root where h crosses from negative to positive is a local minimum of S(u).
    if (ha >= 0 || hb <= 0) continue;
    let lo: number = a;
    let hi: number = b;
    let u: number = a - (ha * (b - a)) / (hb - ha);
    if (u <= lo || u >= hi) u = (lo + hi) / 2;
    const stopWidth: number =
      4 * Number.EPSILON * Math.max(1, Math.abs(lo), Math.abs(hi));
    // Past the cap of Newton steps only halving is left, so no minimum is missed
    // in a bracket that stayed open.
    for (let iter: number = 0; ; ++iter) {
      const hu: number = evalH(u);
      if (hu === 0) break;
      if (hu < 0) lo = u;
      else hi = u;
      if (hi - lo <= stopWidth) break;
      const hp: number = iter < NEWTON_STEPS ? evalHp(u) : 0;
      if (hp > 0) {
        const step: number = hu / hp;
        const next: number = u - step;
        if (Math.abs(step) <= stopWidth) {
          if (next >= lo && next <= hi) u = next;
          break;
        }
        if (next > lo && next < hi) {
          u = next;
          continue;
        }
      }
      const mid: number = (lo + hi) / 2;
      if (mid === lo || mid === hi) break;
      u = mid;
    }
    if (isZero(u) || isZero(lo) || isZero(hi)) return true;
  }
  return false;
}

/** Float64 Horner cancellation guard on a non-negative quartic squared slope. */
const ZERO_ROUNDING = 64 * Number.EPSILON;

/** Newton steps on a monotone cubic derivative segment before only halving is left. */
const NEWTON_STEPS = 24;
