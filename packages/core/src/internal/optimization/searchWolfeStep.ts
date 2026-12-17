/** A function's value and slope at one step. */
export interface IStepSample {
  readonly value: number;
  readonly slope: number;
}

/** One end of the interval that holds the step. */
interface IEnd extends IStepSample {
  readonly at: number;
}

/** The sufficient decrease and the curvature that `_minimize_bfgs` asks for. */
const DECREASE: number = 1e-4;
const CURVATURE: number = 0.9;

/** Bounds of the step, the least width of its interval and the trials allowed. */
const LEAST: number = 1e-100;
const MOST: number = 1e100;
const WIDTH: number = 1e-14;
const TRIALS: number = 99;

/**
 * Find a step downhill that meets the strong Wolfe conditions, or `null`.
 *
 * SciPy e29dcb65a2 (BSD-3-Clause), `scipy/optimize/_dcsrch.py`, `DCSRCH` and
 * `dcstep`, after Moré and Thuente's routine in MINPACK-2, with the constants
 * of `_optimize.py`, `_minimize_bfgs`.
 *
 * @param start The function at step zero, where it falls.
 * @param first The first step to try.
 */
export function searchWolfeStep(
  sample: (step: number) => IStepSample,
  start: IStepSample,
  first: number,
): number | null {
  if (!(start.slope < 0 && first >= LEAST && first <= MOST)) return null;
  const tilt: number = DECREASE * start.slope;
  let near: IEnd = { at: 0, ...start };
  let far: IEnd = near;
  let bracketed: boolean = false;
  let modified: boolean = true;
  let width: number = MOST - LEAST;
  let before: number = 2 * width;
  let low: number = 0;
  let high: number = first + 4 * first;
  let step: number = first;
  for (let i: number = 0; i < TRIALS; ++i) {
    if (!Number.isFinite(step)) return null;
    const { value, slope } = sample(step);
    const limit: number = start.value + step * tilt;
    if (modified && value <= limit && slope >= 0) modified = false;
    if (value <= limit && Math.abs(slope) <= -CURVATURE * start.slope) return step;
    if (bracketed && (step <= low || step >= high || high - low <= WIDTH * high) ||
        step === MOST && value <= limit && slope <= tilt ||
        step === LEAST && (value > limit || slope >= tilt))
      return null;

    // Below the first value and above the limit, the search follows the
    // function less the line of sufficient decrease.
    const lean: number = modified && value <= near.value && value > limit ? tilt : 0;
    const lift = (end: IEnd, by: number): IEnd =>
      ({ at: end.at, value: end.value + end.at * by, slope: end.slope + by });
    const next = chooseStep(
      lift(near, -lean), lift(far, -lean), lift({ at: step, value, slope }, -lean),
      bracketed, low, high,
    );
    near = lift(next.near, lean);
    far = lift(next.far, lean);
    bracketed = next.bracketed;
    step = next.step;
    const gap: number = Math.abs(far.at - near.at);
    if (bracketed) {
      if (gap >= 0.66 * before) step = near.at + (far.at - near.at) / 2;
      before = width;
      width = gap;
      low = Math.min(near.at, far.at);
      high = Math.max(near.at, far.at);
    } else {
      low = step + 1.1 * (step - near.at);
      high = step + 4 * (step - near.at);
    }
    step = Math.min(Math.max(step, LEAST), MOST);
    if (bracketed && (step <= low || step >= high || high - low <= WIDTH * high)) step = near.at;
  }
  return null;
}

/** The source's `dcstep`: the next step, and the interval that holds it. */
function chooseStep(
  near: IEnd,
  far: IEnd,
  last: IEnd,
  bracketed: boolean,
  low: number,
  high: number,
): { near: IEnd; far: IEnd; bracketed: boolean; step: number } {
  const turned: boolean = Math.sign(last.slope) * Math.sign(near.slope) < 0;
  const along: number = near.at - last.at;
  const secant: number = last.at + last.slope / (last.slope - near.slope) * along;
  let step: number;
  if (last.value > near.value) {
    const share: number = cubicShare(near, last);
    const cubic: number = near.at - share * along;
    const quadratic: number = near.at -
      near.slope / ((near.value - last.value) / -along + near.slope) / 2 * along;
    step = Math.abs(cubic - near.at) <= Math.abs(quadratic - near.at)
      ? cubic
      : cubic + (quadratic - cubic) / 2;
    return { near, far: last, bracketed: true, step };
  }
  if (turned) {
    const cubic: number = last.at + cubicShare(last, near) * along;
    step = Math.abs(cubic - last.at) > Math.abs(secant - last.at) ? cubic : secant;
    return { near: last, far: near, bracketed: true, step };
  }
  if (Math.abs(last.slope) < Math.abs(near.slope)) {
    const share: number = cubicShare(last, near, true);
    const cubic: number = share < 0 ? last.at + share * along : last.at > near.at ? high : low;
    const closer: boolean = Math.abs(cubic - last.at) < Math.abs(secant - last.at);
    if (bracketed) {
      step = closer ? cubic : secant;
      const bound: number = last.at + 0.66 * (far.at - last.at);
      step = last.at > near.at ? Math.min(bound, step) : Math.max(bound, step);
    } else {
      const farther: boolean = Math.abs(cubic - last.at) > Math.abs(secant - last.at);
      step = Math.min(Math.max(farther ? cubic : secant, low), high);
    }
  } else if (bracketed) step = last.at + cubicShare(last, far) * (far.at - last.at);
  else step = last.at > near.at ? high : low;
  return { near: last, far, bracketed, step };
}

/**
 * Share of the way from `a` to `b` at which the cubic through both values and
 * slopes is least. With `open` it may have no such place, and the share is then
 * not negative.
 */
function cubicShare(a: IEnd, b: IEnd, open: boolean = false): number {
  const theta: number = 3 * (b.value - a.value) / (a.at - b.at) + a.slope + b.slope;
  const scale: number = Math.max(Math.abs(theta), Math.abs(a.slope), Math.abs(b.slope));
  const square: number = (theta / scale) ** 2 - a.slope / scale * (b.slope / scale);
  const root: number = scale * Math.sqrt(open ? Math.max(0, square) : square);
  const gamma: number = a.at > b.at ? -root : root;
  const share: number = (gamma - a.slope + theta) / (gamma - a.slope + gamma + b.slope);
  return open && root === 0 ? Infinity : share;
}
