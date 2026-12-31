import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMassLoad } from "./IMassLoad";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";
import { needsMassRates } from "./needsMassRates";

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
 * which counts as no load. The bound of that rounding is told with the load.
 *
 * Streams each cubic second derivative inline after the centre pass without allocating a
 * `12 * parts.length` temporary array, preserving exact declared order and parenthesization.
 *
 * @param seconds Length of the step.
 * @param last Whether it is read at the end of the step instead of its begin.
 * @param interior Rates at a strictly interior fraction of the step, when available.
 * @param mass Sum in part order, when the caller has already weighed this exact set.
 */
export function readMassLoad(
  parts: readonly IMassPart[],
  gravity: IAutoMovieVector3,
  begin: IMassReading,
  finish: IMassReading,
  seconds: number,
  last: boolean,
  interior?: { readonly share: number; readonly rates: Float64Array },
  short = needsMassRates(seconds, begin.values, finish.values),
  mass = parts.reduce((sum, one) => sum + one.mass, 0),
): IMassLoad & { readonly centre: IAutoMovieVector3; readonly mass: number } {
  const count: number = parts.length;
  const values: Float64Array = last ? finish.values : begin.values;
  const beginValues: Float64Array = begin.values;
  const finishValues: Float64Array = finish.values;
  const beginRates: Float64Array = begin.rates;
  const finishRates: Float64Array = finish.rates;

  // The greatest place and rate along each axis of the world, and those of all principal axes last.
  let m0: number = 0;
  let m1: number = 0;
  let m2: number = 0;
  let r0: number = 0;
  let r1: number = 0;
  let r2: number = 0;
  let r3: number = 0;
  for (let index: number = 0; index < count; ++index) {
    const base: number = 12 * index;
    m0 = Math.max(m0, Math.abs(beginValues[base]!), Math.abs(finishValues[base]!));
    m1 = Math.max(m1, Math.abs(beginValues[base + 1]!), Math.abs(finishValues[base + 1]!));
    m2 = Math.max(m2, Math.abs(beginValues[base + 2]!), Math.abs(finishValues[base + 2]!));
    r0 = Math.max(r0, Math.abs(beginRates[base]!), Math.abs(finishRates[base]!));
    r1 = Math.max(r1, Math.abs(beginRates[base + 1]!), Math.abs(finishRates[base + 1]!));
    r2 = Math.max(r2, Math.abs(beginRates[base + 2]!), Math.abs(finishRates[base + 2]!));
    for (let own: number = 3; own < 12; ++own) {
      const at: number = base + own;
      r3 = Math.max(r3, Math.abs(beginRates[at]!), Math.abs(finishRates[at]!));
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

  const doubt = (mostPos: number, mostRate: number): number =>
    seconds === 0
      ? 0
      : (ROUNDING * (short ? 10 * mostRate : 6 * (mostPos / seconds + mostRate))) / seconds;
  const pull: number = ROUNDING * AutoMovieGeometryVector3.length(gravity);
  const shakeX: number = doubt(m0, r0) + pull;
  const shakeY: number = doubt(m1, r1) + pull;
  const shakeZ: number = doubt(m2, r2) + pull;
  const shaking: IAutoMovieVector3 = { x: shakeX, y: shakeY, z: shakeZ };
  const maxShake: number = Math.max(shakeX, shakeY, shakeZ);
  const twisting: number = doubt(1, r3);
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

  const interiorRates: Float64Array | undefined = interior?.rates;
  const uShare: number = interior?.share ?? 0;
  const uFactor: number = uShare * (1 - uShare);

  for (let index: number = 0; index < count; ++index) {
    const { mass: own, spread } = parts[index]!;
    const at: number = 12 * index;
    let b0: number = 0;
    let b1: number = 0;
    let b2: number = 0;
    let xbx: number = 0;
    let xby: number = 0;
    let xbz: number = 0;
    let ybx: number = 0;
    let yby: number = 0;
    let ybz: number = 0;
    let zbx: number = 0;
    let zby: number = 0;
    let zbz: number = 0;
    if (seconds !== 0 && !short) {
      if (last) {
        b0 = (2 * (beginRates[at]! + 2 * finishRates[at]! - (3 * (finishValues[at]! - beginValues[at]!)) / seconds)) / seconds;
        b1 = (2 * (beginRates[at + 1]! + 2 * finishRates[at + 1]! - (3 * (finishValues[at + 1]! - beginValues[at + 1]!)) / seconds)) / seconds;
        b2 = (2 * (beginRates[at + 2]! + 2 * finishRates[at + 2]! - (3 * (finishValues[at + 2]! - beginValues[at + 2]!)) / seconds)) / seconds;
        xbx = (2 * (beginRates[at + 3]! + 2 * finishRates[at + 3]! - (3 * (finishValues[at + 3]! - beginValues[at + 3]!)) / seconds)) / seconds;
        xby = (2 * (beginRates[at + 4]! + 2 * finishRates[at + 4]! - (3 * (finishValues[at + 4]! - beginValues[at + 4]!)) / seconds)) / seconds;
        xbz = (2 * (beginRates[at + 5]! + 2 * finishRates[at + 5]! - (3 * (finishValues[at + 5]! - beginValues[at + 5]!)) / seconds)) / seconds;
        ybx = (2 * (beginRates[at + 6]! + 2 * finishRates[at + 6]! - (3 * (finishValues[at + 6]! - beginValues[at + 6]!)) / seconds)) / seconds;
        yby = (2 * (beginRates[at + 7]! + 2 * finishRates[at + 7]! - (3 * (finishValues[at + 7]! - beginValues[at + 7]!)) / seconds)) / seconds;
        ybz = (2 * (beginRates[at + 8]! + 2 * finishRates[at + 8]! - (3 * (finishValues[at + 8]! - beginValues[at + 8]!)) / seconds)) / seconds;
        zbx = (2 * (beginRates[at + 9]! + 2 * finishRates[at + 9]! - (3 * (finishValues[at + 9]! - beginValues[at + 9]!)) / seconds)) / seconds;
        zby = (2 * (beginRates[at + 10]! + 2 * finishRates[at + 10]! - (3 * (finishValues[at + 10]! - beginValues[at + 10]!)) / seconds)) / seconds;
        zbz = (2 * (beginRates[at + 11]! + 2 * finishRates[at + 11]! - (3 * (finishValues[at + 11]! - beginValues[at + 11]!)) / seconds)) / seconds;
      } else {
        b0 = (2 * ((3 * (finishValues[at]! - beginValues[at]!)) / seconds - 2 * beginRates[at]! - finishRates[at]!)) / seconds;
        b1 = (2 * ((3 * (finishValues[at + 1]! - beginValues[at + 1]!)) / seconds - 2 * beginRates[at + 1]! - finishRates[at + 1]!)) / seconds;
        b2 = (2 * ((3 * (finishValues[at + 2]! - beginValues[at + 2]!)) / seconds - 2 * beginRates[at + 2]! - finishRates[at + 2]!)) / seconds;
        xbx = (2 * ((3 * (finishValues[at + 3]! - beginValues[at + 3]!)) / seconds - 2 * beginRates[at + 3]! - finishRates[at + 3]!)) / seconds;
        xby = (2 * ((3 * (finishValues[at + 4]! - beginValues[at + 4]!)) / seconds - 2 * beginRates[at + 4]! - finishRates[at + 4]!)) / seconds;
        xbz = (2 * ((3 * (finishValues[at + 5]! - beginValues[at + 5]!)) / seconds - 2 * beginRates[at + 5]! - finishRates[at + 5]!)) / seconds;
        ybx = (2 * ((3 * (finishValues[at + 6]! - beginValues[at + 6]!)) / seconds - 2 * beginRates[at + 6]! - finishRates[at + 6]!)) / seconds;
        yby = (2 * ((3 * (finishValues[at + 7]! - beginValues[at + 7]!)) / seconds - 2 * beginRates[at + 7]! - finishRates[at + 7]!)) / seconds;
        ybz = (2 * ((3 * (finishValues[at + 8]! - beginValues[at + 8]!)) / seconds - 2 * beginRates[at + 8]! - finishRates[at + 8]!)) / seconds;
        zbx = (2 * ((3 * (finishValues[at + 9]! - beginValues[at + 9]!)) / seconds - 2 * beginRates[at + 9]! - finishRates[at + 9]!)) / seconds;
        zby = (2 * ((3 * (finishValues[at + 10]! - beginValues[at + 10]!)) / seconds - 2 * beginRates[at + 10]! - finishRates[at + 10]!)) / seconds;
        zbz = (2 * ((3 * (finishValues[at + 11]! - beginValues[at + 11]!)) / seconds - 2 * beginRates[at + 11]! - finishRates[at + 11]!)) / seconds;
      }
    } else if (seconds !== 0) {
      const shortBend = (k: number): number => {
        const leaves: number = beginRates[k]!;
        const change: number = finishRates[k]! - leaves;
        const bow: number = interiorRates === undefined
          ? 0
          : (interiorRates[k]! - leaves - uShare * change) / uFactor;
        return (last ? change - bow : change + bow) / seconds;
      };
      b0 = shortBend(at);
      b1 = shortBend(at + 1);
      b2 = shortBend(at + 2);
      xbx = shortBend(at + 3);
      xby = shortBend(at + 4);
      xbz = shortBend(at + 5);
      ybx = shortBend(at + 6);
      yby = shortBend(at + 7);
      ybz = shortBend(at + 8);
      zbx = shortBend(at + 9);
      zby = shortBend(at + 10);
      zbz = shortBend(at + 11);
    }

    const pushX: number = (b0 - gx) * own;
    const pushY: number = (b1 - gy) * own;
    const pushZ: number = (b2 - gz) * own;
    fx += pushX;
    fy += pushY;
    fz += pushZ;

    const rx: number = values[at]! - cx;
    const ry: number = values[at + 1]! - cy;
    const rz: number = values[at + 2]! - cz;
    loose += (Math.abs(rx) + Math.abs(ry) + Math.abs(rz)) * own * maxShake +
      2 * (spread.x + spread.y + spread.z) * twisting;
    mx += ry * pushZ - rz * pushY;
    my += rz * pushX - rx * pushZ;
    mz += rx * pushY - ry * pushX;

    const xvx: number = values[at + 3]!;
    const xvy: number = values[at + 4]!;
    const xvz: number = values[at + 5]!;
    mx += (xvy * xbz - xvz * xby) * spread.x;
    my += (xvz * xbx - xvx * xbz) * spread.x;
    mz += (xvx * xby - xvy * xbx) * spread.x;

    const yvx: number = values[at + 6]!;
    const yvy: number = values[at + 7]!;
    const yvz: number = values[at + 8]!;
    mx += (yvy * ybz - yvz * yby) * spread.y;
    my += (yvz * ybx - yvx * ybz) * spread.y;
    mz += (yvx * yby - yvy * ybx) * spread.y;

    const zvx: number = values[at + 9]!;
    const zvy: number = values[at + 10]!;
    const zvz: number = values[at + 11]!;
    mx += (zvy * zbz - zvz * zby) * spread.z;
    my += (zvz * zbx - zvx * zbz) * spread.z;
    mz += (zvx * zby - zvy * zbx) * spread.z;
  }

  return {
    force: withoutRounding(
      { x: fx, y: fy, z: fz },
      AutoMovieGeometryVector3.scale(shaking, mass),
    ),
    moment: withoutRounding(
      { x: mx, y: my, z: mz },
      { x: loose, y: loose, z: loose },
    ),
    rounding: {
      force: maxShake * mass,
      moment: loose,
    },
    mass,
    centre: { x: cx, y: cy, z: cz },
  };
}

/**
 * Take each component that is no more than its own rounding for nothing.
 *
 * A real one beside it makes it no more real. Its direction would be arbitrary, and a contact that only pushes or
 * that touches at one point would not give it.
 */
function withoutRounding({ x, y, z }: IAutoMovieVector3, most: IAutoMovieVector3): IAutoMovieVector3 {
  return {
    x: Math.abs(x) <= most.x ? 0 : x,
    y: Math.abs(y) <= most.y ? 0 : y,
    z: Math.abs(z) <= most.z ? 0 : z,
  };
}

/** Rounding of a place or a rate that comes from a few products. */
const ROUNDING: number = 64 * Number.EPSILON;
