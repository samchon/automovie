import { AutoMovieEngineMath } from "@automovie/engine";

import type { ISolveRunToeOffPushProps } from "./ISolveRunToeOffPushProps";

/**
 * The toe-off push whose reach meets the contact length, in closed form.
 *
 * Turning the foot about its ball by `r` radians moves the ankle on a circle,
 * so the squared reach is `K + P cos r + Q sin r`, which is
 * `K + R cos(r - φ)` with `R = hypot(P, Q)` and `φ = atan2(Q, P)`
 * ([DLMF 4.21.2](https://dlmf.nist.gov/4.21.E2)). Its crossings are
 * `φ ± acos((contact² - K) / R)`. The push, `-r` in degrees, is taken from
 * the lower side, where the reach still exceeds the contact length, as the
 * bracketed search it replaces keeps it. Like Ruckig's safeguarded root
 * ([`shrink_interval`](https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/roots.hpp#L337-L394)),
 * a case the closed form cannot settle returns none, and the caller keeps
 * its bisection.
 *
 * @param props The plane offsets, the contact length and the bracket.
 * @returns The push in degrees, or none for a degenerate, ambiguous or
 *   uncertain bracket.
 */
export function solveRunToeOffPush(
  props: ISolveRunToeOffPushProps,
): number | undefined {
  const { ahead: a, height: b, z, y, contact, low, high, reach } = props;
  const constant: number = a * a + b * b + z * z + y * y;
  const p: number = 2 * (a * z - b * y);
  const q: number = -2 * (a * y + b * z);
  const radius: number = Math.hypot(p, q);
  if (radius === 0) return undefined;
  const cosine: number = (contact * contact - constant) / radius;
  if (cosine < -1 || cosine > 1) return undefined;
  const phase: number = Math.atan2(q, p);
  const spread: number = Math.acos(cosine);
  const roots: number[] = [];
  for (const angle of [phase + spread, phase - spread]) {
    const degrees: number = (-angle * 180) / Math.PI;
    // The crossing's turn within the bracket, a whole turn from the
    // principal value.
    const turns: number = Math.ceil((low - degrees) / 360);
    const shifted: number = degrees + 360 * turns;
    if (shifted <= high) roots.push(shifted);
  }
  if (roots.length !== 1) return undefined;
  // The lower side of the crossing: the last push the reach exceeds the
  // contact length at, within the rounding of the closed form.
  let push: number = Math.min(high, Math.max(low, roots[0]!));
  for (let step: number = 0; step < 4; ++step) {
    if (reach(push) > contact) return push;
    push = AutoMovieEngineMath.adjacentFloat64(push, false);
    if (push < low) return undefined;
  }
  return undefined;
}
