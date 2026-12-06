import type { IRunToeOffCrossing } from "./IRunToeOffCrossing";
import type { ISolveRunToeOffCrossingProps } from "./ISolveRunToeOffCrossingProps";
import { RUN_TOE_OFF_ROUNDING } from "./RUN_TOE_OFF_ROUNDING";

/**
 * The toe-off push whose reach meets the contact length, in closed form, and
 * the band around it where rounding could still decide the side.
 *
 * Turning the foot about its ball by `r` radians moves the ankle on a circle,
 * so the squared reach is `K + P cos r + Q sin r`, which is
 * `K + R cos(r - φ)` with `R = hypot(P, Q)` and `φ = atan2(Q, P)` by the
 * angle-difference identity ([DLMF 4.21.2](https://dlmf.nist.gov/4.21.E2)).
 * It meets the squared contact length at `r = φ ± acos((contact² - K) / R)`;
 * the push is `-r` in degrees. Only the `φ - acos` family falls through the
 * contact length as the push grows, the side the bracket keeps (the reach
 * exceeds the contact length at `low`).
 *
 * Squared-reach rounding of `RUN_TOE_OFF_ROUNDING` times the squared terms'
 * sum moves the crossing by that much over the slope `R |sin(r - φ)|`, so a
 * push farther than `band` from the root takes the root's side whatever the
 * measured reach rounds to. A bracketed search may then classify such a push
 * by the root and measure only inside the band, and it still visits the same
 * midpoints and returns the same end. Like Ruckig's safeguarded root
 * ([`shrink_interval`](https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/roots.hpp#L337-L394)),
 * a case the closed form cannot settle returns none: a degenerate circle, a
 * contact length off it, a tangent crossing, a rising crossing, or other than
 * one crossing within the bracket widened by the band.
 *
 * @param props The plane offsets, the contact length and the bracket.
 * @returns The crossing push and its band in degrees, or none.
 */
export function solveRunToeOffCrossing(
  props: ISolveRunToeOffCrossingProps,
): IRunToeOffCrossing | undefined {
  const { ahead: a, height: b, z, y, contact, low, high } = props;
  const constant: number = a * a + b * b + z * z + y * y;
  const p: number = 2 * (a * z - b * y);
  const q: number = -2 * (a * y + b * z);
  const radius: number = Math.hypot(p, q);
  if (radius === 0) return undefined;
  const squared: number = contact * contact;
  const cosine: number = (squared - constant) / radius;
  if (!(cosine > -1 && cosine < 1)) return undefined;
  const sine: number = Math.sqrt(1 - cosine * cosine);
  const band: number =
    ((RUN_TOE_OFF_ROUNDING * (constant + radius + squared)) /
      (radius * sine)) *
      (180 / Math.PI) +
    RUN_TOE_OFF_ROUNDING * Math.max(Math.abs(low), Math.abs(high));
  if (!(band < (high - low) / 2)) return undefined;
  const phase: number = Math.atan2(q, p);
  const spread: number = Math.acos(cosine);

  // Every whole turn of each family that lands within the widened bracket.
  function within(angle: number): number[] {
    const degrees: number = (-angle * 180) / Math.PI;
    const first: number = Math.ceil((low - band - degrees) / 360);
    const last: number = Math.floor((high + band - degrees) / 360);
    const out: number[] = [];
    for (let turn: number = first; turn <= last; ++turn)
      out.push(degrees + 360 * turn);
    return out;
  }
  const falling: number[] = within(phase - spread);
  const rising: number[] = within(phase + spread);
  if (falling.length !== 1 || rising.length !== 0) return undefined;
  return { root: falling[0]!, band };
}
