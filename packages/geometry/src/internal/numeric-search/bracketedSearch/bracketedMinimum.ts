import type { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { GOLDEN_SHARE } from "../GOLDEN_SHARE";
import { MINIMUM_ARGUMENT_TOLERANCE } from "../MINIMUM_ARGUMENT_TOLERANCE";

/**
 * Find where a function of one variable is least on an interval, by Brent's
 * method.
 *
 * Each step takes the vertex of the parabola through the three best points when
 * the safeguards admit it, and a golden-section step otherwise. On a unimodal
 * function the search converges superlinearly where smooth and no slower than
 * golden section elsewhere. `f` is read only strictly inside the interval.
 * `tolerance` is the absolute width of the location, to which the bracket
 * shrinks. A stated `limit` ends the search after so many reads even where that
 * width is not reached. Throws for a nonpositive tolerance.
 *
 * Brent 1973, Algorithms for Minimization without Derivatives, chapter 5,
 * `localmin`.
 */
export function bracketedMinimum(
  f: (x: number) => number,
  low: number,
  high: number,
  tolerance: number,
  limit: number = Infinity,
): AutoMovieGeometryMath.IBracketedMinimumResult {
  if (!(tolerance > 0))
    throw new Error("A bracketed minimum needs a positive tolerance");
  let a: number = low < high ? low : high;
  let b: number = low < high ? high : low;
  let x: number = a + GOLDEN_SHARE * (b - a);
  let w: number = x;
  let v: number = x;
  let fx: number = f(x);
  let fw: number = fx;
  let fv: number = fx;
  let d: number = 0;
  let e: number = 0;
  for (let k: number = 1; k < limit; k++) {
    const middle: number = (a + b) * 0.5;
    const absX: number = x < 0 ? -x : x;
    const near: number = MINIMUM_ARGUMENT_TOLERANCE * absX + tolerance;
    const twoNear: number = 2 * near;
    const xm: number = x - middle;
    // Written so that a bracket without a number ends the search too.
    if (!((xm < 0 ? -xm : xm) > twoNear - (b - a) * 0.5)) break;
    const absE: number = e < 0 ? -e : e;
    if (absE > near) {
      // The parabola through (v, fv), (w, fw) and (x, fx).
      const xw: number = x - w;
      const xv: number = x - v;
      const r: number = xw * (fx - fv);
      let q: number = xv * (fx - fw);
      let p: number = xv * q - xw * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      else q = -q;
      const absP: number = p < 0 ? -p : p;
      const halfQE: number = 0.5 * q * e;
      const absHalfQE: number = halfQE < 0 ? -halfQE : halfQE;
      if (absP < absHalfQE && p > q * (a - x) && p < q * (b - x)) {
        e = d;
        d = p / q;
        const uPar: number = x + d;
        if (uPar - a < twoNear || b - uPar < twoNear)
          d = x < middle ? near : -near;
      } else {
        e = x < middle ? b - x : a - x;
        d = GOLDEN_SHARE * e;
      }
    } else {
      e = x < middle ? b - x : a - x;
      d = GOLDEN_SHARE * e;
    }
    const absD: number = d < 0 ? -d : d;
    const u: number = absD >= near ? x + d : x + (d > 0 ? near : -near);
    const fu: number = f(u);
    if (fu <= fx) {
      if (u < x) b = x;
      else a = x;
      v = w;
      fv = fw;
      w = x;
      fw = fx;
      x = u;
      fx = fu;
    } else {
      if (u < x) a = u;
      else b = u;
      if (fu <= fw || w === x) {
        v = w;
        fv = fw;
        w = u;
        fw = fu;
      } else if (fu <= fv || v === x || v === w) {
        v = u;
        fv = fu;
      }
    }
  }
  return { at: x, value: fx };
}
