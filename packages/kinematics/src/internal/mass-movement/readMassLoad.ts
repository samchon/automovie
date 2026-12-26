import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IMassLoad } from "./IMassLoad";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";

/**
 * Tell what a movement asks of its contacts at one end of a short step, about the centre of its
 * mass there.
 *
 * By Newton and Euler it is the sum of `m (c'' - g)`, and about the centre that of
 * `m c x (c'' - g)` and of `s a x a''`, with `c` the centre of a part, `a` its principal axes and
 * `s` its spread along each. The second rates are those of the cubics through the places and rates
 * at both ends. In a step so short that its square loses half the digits, the rounding of the
 * places would count as an acceleration, so there the rates alone tell it, with one inside the step.
 * A step without a length has no acceleration. In free flight only the rounding of the sum is left,
 * which counts as no load.
 *
 * Streams each cubic second derivative inline after the centre pass without allocating a
 * `12 * parts.length` temporary array, preserving exact declared order and parenthesization.
 *
 * @param seconds Length of the step.
 * @param last Whether it is read at the end of the step instead of its begin.
 * @param interior Rates at a strictly interior fraction of the step, when available.
 */
export function readMassLoad(
  parts: readonly IMassPart[],
  gravity: Vector,
  begin: IMassReading,
  finish: IMassReading,
  seconds: number,
  last: boolean,
  interior?: { readonly share: number; readonly rates: Float64Array },
): IMassLoad & { readonly centre: Vector } {
  const count: number = parts.length;
  const values: Float64Array = last ? finish.values : begin.values;
  const beginValues: Float64Array = begin.values;
  const finishValues: Float64Array = finish.values;
  const beginRates: Float64Array = begin.rates;
  const finishRates: Float64Array = finish.rates;

  let mass: number = 0;
  // The greatest place and rate along each axis of the world, and those of all principal axes last.
  const most: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0);
  for (let index: number = 0; index < count; ++index) {
    mass += parts[index]!.mass;
    for (let own: number = 0; own < 12; ++own) {
      const at: number = 12 * index + own;
      const row: number = Math.min(own, 3);
      if (row < 3) most[row] = Math.max(most[row]!, Math.abs(beginValues[at]!), Math.abs(finishValues[at]!));
      most[4 + row] = Math.max(most[4 + row]!, Math.abs(beginRates[at]!), Math.abs(finishRates[at]!));
    }
  }

  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  for (let index: number = 0; index < count; ++index) {
    const at: number = 12 * index;
    const share: number = parts[index]!.mass / mass;
    cx += values[at]! * share;
    cy += values[at + 1]! * share;
    cz += values[at + 2]! * share;
  }

  const short: boolean = seconds * seconds <= CANCELLATION;
  const bend = (at: number): number => {
    if (seconds === 0) return 0;
    const leaves: number = beginRates[at]!;
    const comes: number = finishRates[at]!;
    if (short) {
      // Velocity at fraction u is leaves + u change + u (1 - u) bow.
      // Two rates alone determine only its linear part.
      const change: number = comes - leaves;
      const u: number = interior?.share ?? 0;
      const bow: number = interior === undefined
        ? 0
        : (interior.rates[at]! - leaves - u * change) / (u * (1 - u));
      return (last ? change - bow : change + bow) / seconds;
    }
    const rise: number = (3 * (finishValues[at]! - beginValues[at]!)) / seconds;
    return (
      (2 *
        (last
          ? leaves + 2 * comes - rise
          : rise - 2 * leaves - comes)) /
      seconds
    );
  };

  /** How far the second rates of a row may be off by rounding. */
  const doubt = (row: number): number =>
    seconds === 0
      ? 0
      : (ROUNDING * (short ? 10 * most[4 + row]! : 6 * (most[row]! / seconds + most[4 + row]!))) / seconds;
  const pull: number = ROUNDING * AutoMovieGeometryVector3.length(gravity);
  const shaking: Vector = { x: doubt(0) + pull, y: doubt(1) + pull, z: doubt(2) + pull };
  const twisting: number = doubt(3);
  let loose: number = 0;

  const gx: number = gravity.x;
  const gy: number = gravity.y;
  const gz: number = gravity.z;
  let fx: number = 0;
  let fy: number = 0;
  let fz: number = 0;
  let mx: number = 0;
  let my: number = 0;
  let mz: number = 0;

  for (let index: number = 0; index < count; ++index) {
    const { mass: own, spread } = parts[index]!;
    const at: number = 12 * index;
    const pushX: number = (bend(at) - gx) * own;
    const pushY: number = (bend(at + 1) - gy) * own;
    const pushZ: number = (bend(at + 2) - gz) * own;
    fx += pushX;
    fy += pushY;
    fz += pushZ;

    const rx: number = values[at]! - cx;
    const ry: number = values[at + 1]! - cy;
    const rz: number = values[at + 2]! - cz;
    loose += (Math.abs(rx) + Math.abs(ry) + Math.abs(rz)) * own * Math.max(shaking.x, shaking.y, shaking.z) +
      2 * (spread.x + spread.y + spread.z) * twisting;
    mx += ry * pushZ - rz * pushY;
    my += rz * pushX - rx * pushZ;
    mz += rx * pushY - ry * pushX;

    const xOff: number = at + 3;
    const xvx: number = values[xOff]!;
    const xvy: number = values[xOff + 1]!;
    const xvz: number = values[xOff + 2]!;
    const xbx: number = bend(xOff);
    const xby: number = bend(xOff + 1);
    const xbz: number = bend(xOff + 2);
    mx += (xvy * xbz - xvz * xby) * spread.x;
    my += (xvz * xbx - xvx * xbz) * spread.x;
    mz += (xvx * xby - xvy * xbx) * spread.x;

    const yOff: number = at + 6;
    const yvx: number = values[yOff]!;
    const yvy: number = values[yOff + 1]!;
    const yvz: number = values[yOff + 2]!;
    const ybx: number = bend(yOff);
    const yby: number = bend(yOff + 1);
    const ybz: number = bend(yOff + 2);
    mx += (yvy * ybz - yvz * yby) * spread.y;
    my += (yvz * ybx - yvx * ybz) * spread.y;
    mz += (yvx * yby - yvy * ybx) * spread.y;

    const zOff: number = at + 9;
    const zvx: number = values[zOff]!;
    const zvy: number = values[zOff + 1]!;
    const zvz: number = values[zOff + 2]!;
    const zbx: number = bend(zOff);
    const zby: number = bend(zOff + 1);
    const zbz: number = bend(zOff + 2);
    mx += (zvy * zbz - zvz * zby) * spread.z;
    my += (zvz * zbx - zvx * zbz) * spread.z;
    mz += (zvx * zby - zvy * zbx) * spread.z;
  }

  return {
    force: withoutRounding({ x: fx, y: fy, z: fz }, AutoMovieGeometryVector3.scale(shaking, mass)),
    moment: withoutRounding({ x: mx, y: my, z: mz }, { x: loose, y: loose, z: loose }),
    centre: { x: cx, y: cy, z: cz },
  };
}

/** What is no more than its own rounding is nothing. Its direction would be arbitrary, and no contact that only pushes would give it. */
function withoutRounding(vector: Vector, most: Vector): Vector {
  return Math.abs(vector.x) <= most.x && Math.abs(vector.y) <= most.y && Math.abs(vector.z) <= most.z
    ? { x: 0, y: 0, z: 0 }
    : vector;
}

/** Rounding of a place or a rate that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Squared seconds up to which the rates alone tell a second rate.
 *
 * A place of `x` metres is rounded by `EPSILON x`, which `6 distance / seconds^2` turns into an
 * acceleration of `6 EPSILON x / seconds^2`. At this length that is `6 sqrt(EPSILON) x`, below
 * 1e-7 m/s^2 for each metre and a hundred millionth of gravity, and it grows without an end in
 * shorter steps. The rates err by only `EPSILON rate / seconds`.
 */
const CANCELLATION: number = Math.sqrt(Number.EPSILON);
