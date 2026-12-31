import type {
  AutoMovieCubicBezierControls3,
  IAutoMovieCurveLengthMeasurement64,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { integrateCubicSpeed64 } from "../curve/engineCurve/integrateCubicSpeed64";
import { polynomialUnitRoots } from "../exact-polynomials/polynomialUnitRoots";
import { weldDistance } from "../mesh-topology/weldDistance";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import { cutLength } from "./cutLength";

/** One bisection per binary64 significand bit for a station near a zero-speed end. */
const MAX_ITERATIONS: number = 53;

/**
 * Relative garment station tolerance (`1e-5 * total`, 0.01 mm on a 1 m seam), matching
 * garment finish tolerance and 1000x finer than typical garment panel mesh spacing.
 */
const STATION_TOLERANCE_SHARE: number = 1e-5;

/**
 * Half units by which rounding can move the length of a part, relative to its width times the
 * largest speed.
 *
 * Fewer than 13 rounded operations lead from the control points to a control of the part and as
 * many to the sum that places it. The two components add up to at most the root of two of that.
 */
const OPERATIONS: number = 40;

/**
 * The parameter at which a curve is cut by a coordinate, a length or a share of its length.
 *
 * A coordinate can be met several times, so all roots are found, tangencies too, before one
 * is taken. A length is met within the tolerance of stated lengths and a share within that of
 * stations, where the bounds of all measured lengths count towards the miss.
 *
 * @param control Three points of a quadratic Bezier curve or four of a cubic one.
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode): a share of the length told from one of the parameter
 */
export function cutParameter(
  control: readonly IAutoMovieVector2[],
  mode: "x" | "y" | "length" | "fraction",
  amount: number,
): number | undefined {
  if (mode === "x" || mode === "y") {
    const a: number = control[0]![mode];
    const b: number = control[1]![mode];
    const c: number = control[2]![mode];
    const roots: number[] = polynomialUnitRoots(
      control.length === 3
        ? [a - amount, 2 * (b - a), a - 2 * b + c]
        : [
            a - amount,
            3 * (b - a),
            3 * (a - 2 * b + c),
            control[3]![mode] - a + 3 * (b - c),
          ],
    );
    return roots.length === 1 ? roots[0] : undefined;
  }
  const polyLength: number = cutLength(control);
  if (polyLength <= 0 || polyLength === Infinity) return undefined;
  const steps: ISteps = readSteps(control);
  /** No speed exceeds three times the longest step, and no change of it six times their difference. */
  const fastest: number = 3 * Math.max(...steps.map(lengthOf));
  const steepest: number = 6 * Math.max(
    lengthOf(subtract(steps[1], steps[0])),
    lengthOf(subtract(steps[2], steps[1])),
  );
  // Raising the degree and the factors above can overflow.
  if (fastest === Infinity || steepest === Infinity) return undefined;

  const near: number = weldDistance(polyLength);
  // Two stated lengths can set the ends of a narrow cut. Their difference
  // must survive even where the whole edge is much longer than that cut.
  const allowed = (span: number): number => mode === "length"
    ? near
    : Math.max(STATION_TOLERANCE_SHARE * span, near);
  // The first place that is tried is the middle, so the two halves give its length too.
  const halves = (budget: number): readonly [IMeasured, IMeasured] => [
    measure(0, 0.5, budget),
    measure(0.5, 1, budget),
  ];
  let [first, second]: readonly [IMeasured, IMeasured] = halves(allowed(polyLength) / 5);
  let total: number = first.length + second.length;
  if (total <= 0 || total === Infinity) return undefined;
  const stop: number = allowed(total);
  // The polygon can be much longer than the curve, which then needs a tighter budget.
  if (Math.max(first.error, second.error) > stop / 3) {
    [first, second] = halves(stop / 8);
    total = first.length + second.length;
  }
  const target: number = mode === "length" ? amount : amount * total;
  if (target < 0 || target > total) return undefined;
  if (target === 0) return 0;
  if (target === total) return 1;

  // The errors are those of the distance less the target. A share of the total takes part in both.
  const share: number = mode === "length" ? 0 : amount;
  const whole: number = first.error + second.error;
  const rounded: number = roundingBound(2, total);
  let low: IPlace = { t: 0, distance: 0, error: share * whole + rounded };
  let high: IPlace = { t: 1, distance: total, error: (1 - share) * whole + rounded };
  let here: IPlace = {
    t: 0.5,
    distance: first.length,
    error: (1 - share) * first.error + share * second.error + rounded,
  };
  /** What the later measurements may still add to the error. */
  let unused: number = stop / 4;
  for (let iteration: number = 0; iteration < MAX_ITERATIONS; ++iteration) {
    const miss: number = target - here.distance;
    if (Math.abs(miss) + here.error <= stop) return here.t;
    if (miss > 0) low = here;
    else high = here;
    const { step, speed } = stepFor(here.t, miss);
    let t: number = here.t + step;
    if (t > low.t && t < high.t) {
      // A short step needs no measurement, because the speed cannot change more than this on it.
      const way: number = t - here.t;
      const left: number = Math.abs(miss - speed * way) +
        (steepest / 2) * way * way +
        roundingBound(16, fastest * way);
      if (left + here.error <= stop) return t;
    } else t = (low.t + high.t) / 2;
    if (t <= low.t || t >= high.t) return undefined;
    const forward: boolean = t - low.t <= high.t - t;
    const part: IMeasured = forward
      ? measure(low.t, t, unused / 2)
      : measure(t, high.t, unused / 2);
    unused = Math.max(0, unused - part.error);
    const distance: number = forward ? low.distance + part.length : high.distance - part.length;
    here = {
      t,
      distance,
      error: (forward ? low : high).error + part.error + roundingBound(1, distance),
    };
  }
  return undefined;

  /**
   * The step that covers a distance if the speed goes on changing as it does at a place.
   *
   * Without speed the curve sets out either way with its acceleration. Where the change of speed
   * would stop the curve before it covers the distance, the speed alone gives the step.
   */
  function stepFor(t: number, miss: number): { readonly step: number; readonly speed: number } {
    const velocity: IAutoMovieVector2 = polar(steps, t, t);
    const acceleration: IAutoMovieVector2 = {
      x: 6 * ((1 - t) * (steps[1].x - steps[0].x) + t * (steps[2].x - steps[1].x)),
      y: 6 * ((1 - t) * (steps[1].y - steps[0].y) + t * (steps[2].y - steps[1].y)),
    };
    const third: number = lengthOf(velocity);
    if (third === 0) {
      const pull: number = lengthOf(acceleration);
      const reached: number = pull > 0 ? Math.sqrt(2 * (Math.abs(miss) / pull)) : 0;
      return { step: miss > 0 ? reached : -reached, speed: 0 };
    }
    const speed: number = 3 * third;
    /** The step at this speed, and the share by which the speed changes per parameter. */
    const plain: number = miss / speed;
    const change: number =
      ((velocity.x / third) * acceleration.x + (velocity.y / third) * acceleration.y) / speed;
    const square: number = 1 + 2 * change * plain;
    return { step: (2 * plain) / (1 + (square >= 0 ? Math.sqrt(square) : 1)), speed };
  }

  /** The length between two parameters with a bound of its error, in the unit of the points. */
  function measure(from: number, to: number, budget: number): IMeasured {
    const width: number = to - from;
    const start: IAutoMovieVector2 = polar(steps, from, from);
    const between: IAutoMovieVector2 = polar(steps, from, to);
    const end: IAutoMovieVector2 = polar(steps, to, to);
    // The part of a cubic curve is a cubic curve, here moved to start at the origin.
    const a: IAutoMovieVector2 = { x: width * start.x, y: width * start.y };
    const b: IAutoMovieVector2 = { x: a.x + width * between.x, y: a.y + width * between.y };
    const span: AutoMovieCubicBezierControls3 = [
      [0, 0, 0],
      [a.x, a.y, 0],
      [b.x, b.y, 0],
      [b.x + width * end.x, b.y + width * end.y, 0],
    ];
    const { lengthMm, differenceMm }: IAutoMovieCurveLengthMeasurement64 =
      integrateCubicSpeed64(span, budget);
    return {
      length: lengthMm,
      error: differenceMm + width * roundingBound(OPERATIONS, fastest),
    };
  }
}

/** The ways between the four control points of a cubic curve. */
type ISteps = readonly [IAutoMovieVector2, IAutoMovieVector2, IAutoMovieVector2];

interface IMeasured {
  readonly length: number;

  /** Bound of the error of the length. */
  readonly error: number;
}

/** A place on the curve, by its parameter. */
interface IPlace {
  readonly t: number;

  /** Length of the curve up to it. */
  readonly distance: number;

  /** Bound of the error of that length less the one that is sought. */
  readonly error: number;
}

/** Read the steps of a cubic curve, or those of a quadratic one after it is raised to a cubic. */
function readSteps(control: readonly IAutoMovieVector2[]): ISteps {
  const first: IAutoMovieVector2 = subtract(control[1]!, control[0]!);
  const next: IAutoMovieVector2 = subtract(control[2]!, control[1]!);
  if (control.length !== 3) return [first, next, subtract(control[3]!, control[2]!)];
  return [
    { x: (2 * first.x) / 3, y: (2 * first.y) / 3 },
    { x: (first.x + next.x) / 3, y: (first.y + next.y) / 3 },
    { x: (2 * next.x) / 3, y: (2 * next.y) / 3 },
  ];
}

/** Read a third of the velocity by its polar form, which at equal parameters is the velocity there. */
function polar([a, b, c]: ISteps, s: number, t: number): IAutoMovieVector2 {
  const first: number = (1 - s) * (1 - t);
  const second: number = (1 - s) * t + s * (1 - t);
  const third: number = s * t;
  return {
    x: first * a.x + second * b.x + third * c.x,
    y: first * a.y + second * b.y + third * c.y,
  };
}

function subtract(a: IAutoMovieVector2, b: IAutoMovieVector2): IAutoMovieVector2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

function lengthOf({ x, y }: IAutoMovieVector2): number {
  return hypotBinary64(x, y);
}
