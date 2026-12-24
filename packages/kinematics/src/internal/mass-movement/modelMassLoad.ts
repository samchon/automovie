import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { ILevelFrame } from "./ILevelFrame";
import type { IMassLoadModel } from "./IMassLoadModel";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import type { IMassVariation } from "./IMassVariation";
import { controlPolynomial } from "./controlPolynomial";
import { cutLevelCurve } from "./cutLevelCurve";

/** Coefficients of a vector from the lowest order up, three numbers for each order. */
type Polynomial = Float64Array;

const NAMES = ["x", "y", "z"] as const;

/** Share of a number by which the few sums of its second rate may round it. */
const ROUNDING: number = 64 * Number.EPSILON;

const WORLD: ILevelFrame = {
  enter: (vector) => vector,
  leave: (vector) => vector,
};

/**
 * Write what a movement asks of its contacts over an interval, from both of its ends.
 *
 * By Newton and Euler it is the sum of `m (c'' - g)`, and about a fixed place that of
 * `m c x (c'' - g)` and of `s a x a''`, with `c` the centre of a part, `a` its principal
 * axes and `s` its spread along each, less what is applied. Centres and axes are taken as
 * the cubics through their places and rates at both ends. A cubic of that kind misses its
 * curve by at most `h^4 / 384` times the fourth rate, and the second rate by at most
 * `h^2 / 12` times it. So no acceleration has to be read. A second rate is a difference of places
 * over `h^2`, so their rounding grows as the interval gets shorter. It is part of what is left out.
 *
 * Where all contacts go one way without a turn, the place about which the moment is told
 * goes with them, by `s` from the begin on, which takes `s x f` from the moment. The load is
 * then the one on contacts that rest where they were read.
 *
 * @param bounds What each part cannot exceed.
 * @param way How far the contacts are from where they were read, or `null` when they rest.
 */
export function modelMassLoad(
  parts: readonly IMassPart[],
  gravity: Vector,
  applied: readonly AutoMovieKinematicsMassMovement.IApplied[],
  { start, end }: IAutoMovieMotionInterval,
  begin: IMassReading,
  finish: IMassReading,
  bounds: readonly IMassVariation[],
  way: IAutoMovieStagedCurve | null,
): IMassLoadModel {
  const length: number = end - start;
  const square: number = length * length;
  const fall: number = V.length(gravity);
  const mass: number = parts.reduce((sum, part) => sum + part.mass, 0);
  const cubics: readonly Polynomial[] = parts.map((_, index) =>
    cubicsBetween(begin, finish, 12 * index, length),
  );
  const centre: Polynomial = new Float64Array(12);
  for (const [index, cubic] of cubics.entries())
    for (let number: number = 0; number < 12; ++number)
      centre[number]! += (parts[index]!.mass /
      mass) * cubic[number]!;
  const about: Vector = { x: centre[0]!, y: centre[1]!, z: centre[2]! };

  const force: Polynomial = new Float64Array(3 * 7);
  const moment: Polynomial = new Float64Array(3 * 7);
  let missedForce: number = 0;
  let missedMoment: number = 0;
  let missedCentre: number = 0;
  let [roundedForce, roundedMoment]: [number, number] = [0, 0];
  for (const [index, { mass: own, spread }] of parts.entries()) {
    const cubic: Polynomial = cubics[index]!;
    const place: Polynomial = cubic.slice(0, 12);
    const change: Polynomial = twiceDerived(cubic, 0);
    for (const [axis, name] of NAMES.entries()) {
      place[axis]! -= about[name];
      change[axis]! -= gravity[name];
    }
    for (let number: number = 0; number < 6; ++number)
      force[number]! += own * change[number]!;
    addCross(moment, place, change, own);
    for (const [axis, name] of NAMES.entries())
      if (spread[name] !== 0)
        addCross(moment, cubic.subarray(12 * (axis + 1), 12 * (axis + 2)), twiceDerived(cubic, 12 * (axis + 1)), spread[name]);

    const { place: places, axes } = bounds[index]!;
    const far: number = Math.max(
      ...controlVectors(place, length, 3).map(V.length),
    );
    const placed: number = (square * square * places[3]!) / 384;
    const pushed: number = (square * places[3]!) / 12;
    const turned: number = (square * square * axes[3]!) / 384;
    const spun: number = (square * axes[3]!) / 12;
    const wide: number = Math.abs(spread.x) +
      Math.abs(spread.y) +
      Math.abs(spread.z);
    if (length > 0 && moves(begin, finish, 12 * index)) {
      const [far0, far1] = [begin, finish].map(({ values }) =>
        Math.max(
          ...[0, 1, 2].map((axis) => Math.abs(values[12 * index + axis]!)),
        ),
      );
      const [shaken, spinning]: readonly [number, number] = [
        (ROUNDING * Math.max(far0!, far1!)) / square,
        ROUNDING / square,
      ];
      roundedForce += own * shaken;
      roundedMoment += own * far * shaken + wide * spinning;
    }
    missedCentre += (own / mass) * placed;
    missedForce += own * pushed;
    missedMoment += own * (placed * (places[1]! + fall) + far * pushed)
      + wide * (turned * (axes[1]! + spun) + spun);
  }

  for (const { force: push, moment: twist, at } of applied) {
    const pushes: Polynomial = cutCurve(push, start, end);
    const arm: Polynomial = at ? cutCurve(at, start, end) : centre.slice();
    for (const [axis, name] of NAMES.entries()) arm[axis]! -= about[name];
    for (let number: number = 0; number < 12; ++number)
      force[number]! -= pushes[number]!;
    addCross(moment, arm, pushes, -1);
    if (twist)
      for (
      const [number, value] of
      cutCurve(twist, start, end).entries()
    )
      moment[number]! -=
      value;
    if (!at)
      missedMoment +=
        missedCentre * Math.max(...controlVectors(pushes, length, 3).map(V.length));
  }
  let base: Vector = about;
  if (way) {
    const shift: Polynomial = cutCurve(way, start, end);
    base = V.subtract(about, { x: shift[0]!, y: shift[1]!, z: shift[2]! });
    shift.fill(0, 0, 3);
    // No force has more than four orders.
    addCross(moment, shift, force.subarray(0, 12), -1);
    missedMoment +=
      missedForce * Math.max(...controlVectors(shift, length, 3).map(V.length));
  }
  missedForce += roundedForce;
  missedMoment += roundedMoment;
  const degree: number = applied.length ? 6 : 4;
  const moments: readonly Vector[] = controlVectors(moment, length, degree);
  return {
    about: base,
    force: missedForce,
    moment: missedMoment,
    rounding: { force: roundedForce, moment: roundedMoment },
    controls: controlVectors(force, length, degree).map((one, index) => ({
      force: one,
      moment: moments[index]!,
    })),
  };
}

/** Whether a part has moved or moves at an end. One at rest has second rates of 0 without rounding. */
function moves(
  begin: IMassReading,
  finish: IMassReading,
  from: number,
): boolean {
  for (let at: number = from; at < from + 12; ++at)
    if (
      begin.values[at] !== finish.values[at] ||
      begin.rates[at] !== 0 ||
      finish.rates[at] !== 0
    )
      return true;
  return false;
}

/** The four cubics of one part, each through the values and rates of both ends. */
function cubicsBetween(
  begin: IMassReading,
  finish: IMassReading,
  from: number,
  length: number,
): Polynomial {
  const cubics: Polynomial = new Float64Array(48);
  for (let number: number = 0; number < 12; ++number) {
    const at: number = 12 * Math.floor(number / 3) + (number % 3);
    const value: number = begin.values[from + number]!;
    const first: number = begin.rates[from + number]!;
    cubics[at] = value;
    if (length === 0) continue;
    const last: number = finish.rates[from + number]!;
    const slope: number = (finish.values[from + number]! - value) / length;
    cubics[at + 3] = first;
    cubics[at + 6] = (3 * slope - 2 * first - last) / length;
    cubics[at + 9] = (first + last - 2 * slope) / (length * length);
  }
  return cubics;
}

/** The second derivative of the cubic of a vector that begins at a place. */
function twiceDerived(cubics: Polynomial, from: number): Polynomial {
  return cubics.slice(from + 6, from + 12).map(
    (value, index) => value * (index < 3 ? 2 : 6),
  );
}

/** Add the product `a x b` of two polynomials times a factor. */
function addCross(
  sum: Polynomial,
  a: Polynomial,
  b: Polynomial,
  factor: number,
): void {
  for (let i: number = 0; i < a.length; i += 3)
    for (let j: number = 0; j < b.length; j += 3) {
      const at: number = i + j;
      sum[at]! += factor * (a[i + 1]! * b[j + 2]! - a[i + 2]! * b[j + 1]!);
      sum[at + 1]! += factor * (a[i + 2]! * b[j]! - a[i]! * b[j + 2]!);
      sum[at + 2]! += factor * (a[i]! * b[j + 1]! - a[i + 1]! * b[j]!);
    }
}

/** The control vectors of a polynomial over a length of time. */
function controlVectors(
  polynomial: Polynomial,
  length: number,
  degree: number,
): readonly Vector[] {
  const [x, y, z] = [0, 1, 2].map((axis) =>
    controlPolynomial(
      Array.from(
        { length: polynomial.length / 3 },
        (_, order) => polynomial[3 * order + axis]!,
      ),
      length,
      degree,
    ),
  );
  return x!.map((value, index) => ({ x: value, y: y![index]!, z: z![index]! }));
}

/** The piece of a curve that holds between two seconds, from the first one on. */
function cutCurve(
  curve: IAutoMovieStagedCurve,
  begin: number,
  end: number,
): Polynomial {
  const { x, y, z } = cutLevelCurve(curve, { begin, end }, WORLD);
  return Float64Array.from(
    [0, 1, 2, 3].flatMap((order) => [x[order]!, y[order]!, z[order]!]),
  );
}
