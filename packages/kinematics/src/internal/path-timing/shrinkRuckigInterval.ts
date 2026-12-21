import { differentiateRuckigPolynomial } from "./differentiateRuckigPolynomial";
import { evaluateRuckigPolynomial } from "./evaluateRuckigPolynomial";
import { RUCKIG_ROOT_TOLERANCE } from "./RUCKIG_ROOT_TOLERANCE";

/**
 * Bracketed Newton-bisection root finder on `[l, h]` with opposite endpoint signs.
 *
 * Adapted from pantor/ruckig@14c9814ff0 include/ruckig/roots.hpp:315-395 (MIT).
 */
export function shrinkRuckigInterval(p: readonly number[], l: number, h: number, maxIts = 128): number {
  const fl = evaluateRuckigPolynomial(p, l);
  const fh = evaluateRuckigPolynomial(p, h);
  if (fl === 0) return l;
  if (fh === 0) return h;
  if (fl > 0) {
    const tmp = l;
    l = h;
    h = tmp;
  }
  let rts = (l + h) / 2;
  let dxold = Math.abs(h - l);
  let dx = dxold;
  const deriv = differentiateRuckigPolynomial(p);
  let f = evaluateRuckigPolynomial(p, rts);
  let df = evaluateRuckigPolynomial(deriv, rts);
  for (let j = 0; j < maxIts; ++j) {
    if (
      df === 0 ||
      ((rts - h) * df - f) * ((rts - l) * df - f) > 0 ||
      Math.abs(2 * f) > Math.abs(dxold * df)
    ) {
      dxold = dx;
      dx = (h - l) / 2;
      rts = l + dx;
      if (l === rts) break;
    } else {
      dxold = dx;
      dx = f / df;
      const temp = rts;
      rts -= dx;
      if (temp === rts) break;
    }
    if (Math.abs(dx) < RUCKIG_ROOT_TOLERANCE) break;
    f = evaluateRuckigPolynomial(p, rts);
    df = evaluateRuckigPolynomial(deriv, rts);
    if (f < 0) l = rts;
    else h = rts;
  }
  return rts;
}
