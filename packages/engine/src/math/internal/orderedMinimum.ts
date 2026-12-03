/*
 * Brent's search (`AutoMovieEngineMath.bracketedMinimum`) over candidates
 * ranked by an order rather than a value: the candidate a probe gives at the
 * least argument found.
 *
 * Brent's `localmin` keeps its bracket by comparisons alone: a trial `u`
 * replaces the best `x` when `f(u) <= f(x)` and otherwise cuts the bracket
 * at `u`, and the second and third best are kept the same way. Here every
 * such comparison is the order's (`!better(x, u)` for `f(u) <= f(x)`), so
 * on an order that is unimodal on the interval the bracket holds its least
 * candidate exactly as it holds a function's low. Only the parabolic
 * proposal needs numbers: it is fitted through `value` of the three kept
 * candidates, and a proposal the safeguards admit is still only a trial
 * inside the bracket, so a `value` that follows the order where the
 * candidates are alike (a smooth stretch) makes the search fast there and
 * one that does not slows it to golden steps without changing what it
 * keeps. The answer is a probed candidate; a trial that ties the best
 * becomes the best, as `f(u) <= f(x)` does.
 * Parameter props: The probe, the strict order, the proposal value, the
 * interval, the tolerance as in `bracketedMinimum` and the most probes.
 * Returns: The best candidate probed.
 */
export function orderedMinimum<T>(props: IOrderedMinimumProps<T>): T {
  if (props.tolerance <= 0)
    throw new Error("A bracketed minimum needs a positive tolerance");
  const { probe, better, value, tolerance } = props;
  const limit: number = props.limit ?? 64;
  let a: number = Math.min(props.low, props.high);
  let b: number = Math.max(props.low, props.high);
  let x: number = a + GOLDEN * (b - a);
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
  for (let k: number = 1; k < limit; k++) {
    const middle: number = (a + b) / 2;
    const near: number = EPSILON * Math.abs(x) + tolerance;
    if (Math.abs(x - middle) <= 2 * near - (b - a) / 2) break;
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
        if (u - a < 2 * near || b - u < 2 * near)
          d = x < middle ? near : -near;
        parabolic = true;
      }
    }
    if (!parabolic) {
      e = x < middle ? b - x : a - x;
      d = GOLDEN * e;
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

/*
 * The `props` of `orderedMinimum`.
 */
interface IOrderedMinimumProps<T> {
  /*
   * The candidate at an argument; called only inside the interval.
   */
  probe: (x: number) => T;

  /*
   * Whether the first candidate is strictly ahead of the second.
   */
  better: (a: T, b: T) => boolean;

  /*
   * A number the parabolic proposal is fitted through.
   */
  value: (candidate: T) => number;

  /*
   * One end of the interval.
   */
  low: number;

  /*
   * The other end.
   */
  high: number;

  /*
   * The absolute width the least candidate is located to; positive.
   */
  tolerance: number;

  /*
   * The most probes; 64 when absent.
   */
  limit?: number;
}

/*
 * The golden section's smaller share, `(3 - sqrt 5) / 2`.
 */
const GOLDEN: number = (3 - Math.sqrt(5)) / 2;

/*
 * The relative tolerance of an argument: the square root of the double
 * precision, below which a function's rounding hides its curvature (Brent
 * 1973).
 */
const EPSILON: number = Math.sqrt(Number.EPSILON);
