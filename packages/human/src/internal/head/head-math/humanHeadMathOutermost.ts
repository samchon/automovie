import type { IAutoMovieHumanHeadMath } from "@automovie/interface";

/**
 * Outermost root of `h(r) = 1` along a ray, for `h` the convex gauge of a
 * convex body: one bisection when the ray starts inside, else from the body's
 * nearest approach; nothing when the ray misses it.
 */
export function humanHeadMathOutermost(
  h: IAutoMovieHumanHeadMath.OutermostH,
  reach: number,
): number {
  let lo: number = 0;
  let fl: number = h(0) - 1;
  if (fl >= 0) {
    // Golden-section search of the convex gauge's least value, stopped at
    // the first point inside the body: along a ray a convex body is one
    // interval, so every inside point leads to the same outer root.
    let a: number = 0;
    let b: number = reach;
    let inside: boolean = false;
    for (let i: number = 0; i < 40 && !inside; i++) {
      const c: number = b - 0.618034 * (b - a);
      const d: number = a + 0.618034 * (b - a);
      const hc: number = h(c);
      const hd: number = h(d);
      if (hc < 1 || hd < 1) {
        lo = hc <= hd ? c : d;
        fl = Math.min(hc, hd) - 1;
        inside = true;
      } else if (hc < hd) b = d;
      else a = c;
    }
    if (!inside) {
      lo = (a + b) / 2;
      fl = h(lo) - 1;
      if (fl >= 0) return 0;
    }
  }
  let hi: number = Math.max(lo + 1, reach);
  let fh: number = h(hi) - 1;
  while (fh < 0) {
    hi *= 2;
    fh = h(hi) - 1;
  }
  // The crossing by the Illinois rule (regula falsi halving the stale end's
  // value), the inside end returned as before, to 1e-10 mm.
  let side: number = 0;
  for (let i: number = 0; i < 100 && hi - lo > 1e-10; i++) {
    const m: number = (lo * fh - hi * fl) / (fh - fl);
    const fm: number = h(m) - 1;
    // An exact root ends the march: kept as the outer end, it would pin every
    // later secant to itself and leave the inside end short of the crossing.
    if (fm === 0) return m;
    if (fm < 0) {
      lo = m;
      fl = fm;
      if (side === -1) fh /= 2;
      side = -1;
    } else {
      hi = m;
      fh = fm;
      if (side === 1) fl /= 2;
      side = 1;
    }
  }
  return lo;
}
