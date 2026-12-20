import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanHeadMath } from "@automovie/interface";

/**
 * Bounded exponent of the horizontal super-ellipse proxy for a tape.
 * Bisection stays in [1.6,6]; an unattainable target approaches an end.
 * This does not close the actual conic or the anatomical oblique path.
 */
export function humanHeadVaultVaultPower(
  length: number,
  breadth: number,
  tape: number,
): number {
  const a: number = length / 2;
  const b: number = breadth / 2;
  function around(p: number): number {
    let sum: number = 0;
    let last: IAutoMovieHumanHeadMath.P2 = [a, 0];
    for (let i: number = 1; i <= 360; i++) {
      const t: number = (Math.PI * 2 * i) / 360;
      const c: number = Math.cos(t);
      const s: number = Math.sin(t);
      const q: IAutoMovieHumanHeadMath.P2 = [
        a * Math.sign(c) * AutoMovieGeometryMath.pow(Math.abs(c), 2 / p),
        b * Math.sign(s) * AutoMovieGeometryMath.pow(Math.abs(s), 2 / p),
      ];
      sum += Math.hypot(q[0] - last[0], q[1] - last[1]);
      last = q;
    }
    return sum;
  }
  let lo: number = 1.6;
  let hi: number = 6;
  for (let i: number = 0; i < 40; i++) {
    const mid: number = (lo + hi) / 2;
    if (around(mid) < tape) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
