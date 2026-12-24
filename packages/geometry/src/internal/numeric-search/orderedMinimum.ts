import { AutoMovieGeometryNumericSearchOperations } from "../../operations/AutoMovieGeometryNumericSearchOperations";
import type { IOrderedMinimumProps } from "./IOrderedMinimumProps";

const GOLDEN_SHARE = AutoMovieGeometryNumericSearchOperations.GOLDEN_SHARE;
const MINIMUM_ARGUMENT_TOLERANCE = AutoMovieGeometryNumericSearchOperations.MINIMUM_ARGUMENT_TOLERANCE;

/**
 * Run Brent's minimum search over candidates ranked by a strict order.
 *
 * Every comparison of `bracketedMinimum` becomes the order's, with `!better(x,
 * u)` for `f(u) <= f(x)`. On an order unimodal on the interval, the bracket
 * thus keeps the best candidate. Only the parabolic proposal fits through
 * `value`: one that follows the order speeds the search, and one that does not
 * slows it to golden steps. Returns the best probed candidate; a tie with the
 * best replaces it. The bracket shrinks to the tolerance, which ends the search.
 * Throws for a nonpositive tolerance.
 */
export function orderedMinimum<T>(props: IOrderedMinimumProps<T>): T {
  if (props.tolerance <= 0)
    throw new Error("A bracketed minimum needs a positive tolerance");
  const { probe, better, value, tolerance } = props;
  let a: number = Math.min(props.low, props.high);
  let b: number = Math.max(props.low, props.high);
  let x: number = a + GOLDEN_SHARE * (b - a);
  let w: number = x;
  let v: number = x;
  let tx: T = probe(x);
  let tw: T = tx;
  let tv: T = tx;
  let fx: number = value(tx);
  let fw: number = fx;
  let fv: number = fx;
  let d: number = 0;
  let e: number = 0;
  for (;;) {
    const middle: number = (a + b) / 2;
    const near: number = MINIMUM_ARGUMENT_TOLERANCE * Math.abs(x) + tolerance;
    // Written so that a bracket without a number ends the search too.
    if (!(Math.abs(x - middle) > 2 * near - (b - a) / 2)) break;
    let parabolic: boolean = false;
    if (Math.abs(e) > near) {
      // The parabola through (v, fv), (w, fw) and (x, fx).
      const r: number = (x - w) * (fx - fv);
      let q: number = (x - v) * (fx - fw);
      let p: number = (x - v) * q - (x - w) * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      else q = -q;
      if (
        Math.abs(p) < Math.abs(0.5 * q * e) &&
        p > q * (a - x) &&
        p < q * (b - x)
      ) {
        e = d;
        d = p / q;
        const u: number = x + d;
        if (u - a < 2 * near || b - u < 2 * near) d = x < middle ? near : -near;
        parabolic = true;
      }
    }
    if (!parabolic) {
      e = x < middle ? b - x : a - x;
      d = GOLDEN_SHARE * e;
    }
    const u: number =
      Math.abs(d) >= near ? x + d : x + (d > 0 ? near : -near);
    const tu: T = probe(u);
    const fu: number = value(tu);
    if (!better(tx, tu)) {
      if (u < x) b = x;
      else a = x;
      v = w;
      fv = fw;
      tv = tw;
      w = x;
      fw = fx;
      tw = tx;
      x = u;
      fx = fu;
      tx = tu;
    } else {
      if (u < x) a = u;
      else b = u;
      if (!better(tw, tu) || w === x) {
        v = w;
        fv = fw;
        tv = tw;
        w = u;
        fw = fu;
        tw = tu;
      } else if (!better(tv, tu) || v === x || v === w) {
        v = u;
        fv = fu;
        tv = tu;
      }
    }
  }
  return tx;
}
