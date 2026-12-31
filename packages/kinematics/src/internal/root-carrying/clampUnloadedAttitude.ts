import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IUnloadedAttitudeEdge } from "./IUnloadedAttitudeEdge";

/**
 * Give a fitted attitude the angular acceleration of the flight at each edge where the
 * contacts bear nothing.
 *
 * A contact without a load gives no moment, so `I α + ω × I ω = 0` holds there. The movement
 * already obeys that, but a cubic fitted to its values and rates misses its second derivative.
 * For equal halves the piece gets a correction whose second derivative is `g` at both
 * ends and `-g` in the middle, linear between them. Its value and rate are 0 at both ends. It is
 * greatest in the middle, `g h² / 24` over a piece of `h` seconds.
 *
 * @param releases Incoming endpoint samples before fitting, so a zero at release stays exact.
 * @param limit Greatest turn by which a correction may move the attitude, radians. An edge that
 *   needs more keeps its fitted piece, and the check of the support tells the moment it lacks.
 */
export function clampUnloadedAttitude(
  attitude: IAutoMovieStagedCurve,
  edges: readonly IUnloadedAttitudeEdge[],
  limit: number,
  releases?: ReadonlyMap<number, IEndpoint | undefined>,
): IAutoMovieStagedCurve {
  if (edges.length === 0) return attitude;
  const { times, coefficients } = attitude;
  const pieces: number = times.length - 1;
  const changes: Map<number, IChange> = new Map();
  for (const edge of edges) {
    const piece: number = pieceBeside(times, edge);
    if (piece < 0 || piece >= pieces || changes.has(piece)) continue;
    const start: number = times[piece]!;
    const end: number = times[piece + 1]!;
    const middle: number = middleOf(start, end);
    // Two neighbouring binary64 seconds have none between them.
    if (middle <= start || middle >= end) continue;
    // From either end the extremum lies in the longer half, at most
    // that half's squared duration times the edge acceleration over six.
    const longer = Math.max(middle - start, end - middle);
    const change: IChange | null = changeAt(
      coefficients,
      16 * piece,
      edge.sign < 0 ? end - start : 0,
      edge.inertia,
      edge.sign < 0 ? releases?.get(end) : undefined,
      (6 * limit) / (longer * longer),
    );
    if (change !== null) changes.set(piece, change);
  }
  if (changes.size === 0) return attitude;

  const nextTimes: Float64Array = new Float64Array(times.length + changes.size);
  const next: Float64Array = new Float64Array(16 * (pieces + changes.size));
  nextTimes[0] = times[0]!;
  let out: number = 0;
  for (let piece: number = 0; piece < pieces; ++piece) {
    const change: IChange | undefined = changes.get(piece);
    if (change === undefined)
      next.set(coefficients.subarray(16 * piece, 16 * (piece + 1)), 16 * out);
    else {
      const middle: number = middleOf(times[piece]!, times[piece + 1]!);
      writeHalves(
        next,
        16 * out,
        coefficients,
        16 * piece,
        middle - times[piece]!,
        times[piece + 1]! - middle,
        change,
      );
      nextTimes[++out] = middle;
    }
    nextTimes[++out] = times[piece + 1]!;
  }
  return { ...attitude, times: nextTimes, coefficients: next };
}

interface IEndpoint {
  readonly values: Float64Array;
  readonly rates: Float64Array;
}

interface IChange {
  readonly difference: IAutoMovieQuaternion;
  readonly acceleration: IAutoMovieQuaternion;
  readonly release: { readonly q: IAutoMovieQuaternion; readonly rate: IAutoMovieQuaternion } | null;
}

function middleOf(start: number, end: number): number {
  return start + (end - start) / 2;
}

/** The piece on the side of the contacts, or one outside of the curve where no knot is at the edge. */
function pieceBeside(
  times: Float64Array,
  { second, sign }: IUnloadedAttitudeEdge,
): number {
  const knot: number = times.indexOf(second);
  return knot < 0 ? -1 : sign < 0 ? knot - 1 : knot;
}

/**
 * What the second derivative of the quaternion lacks to turn freely, or `null` where it lacks
 * nothing or more than `most`, rad/s².
 *
 * With `q' = (ω / 2 + r) q` a change `Δα` of the angular acceleration is `Δα q / 2` of `q''`.
 */
function changeAt(
  coefficients: Float64Array,
  base: number,
  seconds: number,
  inertia: Float64Array | null,
  endpoint: IEndpoint | undefined,
  most: number,
): IChange | null {
  const read = (evaluate: typeof AutoMovieGeometryCubicPieceOperations.cubicValue): IAutoMovieQuaternion => ({
    x: evaluate(coefficients, base, seconds),
    y: evaluate(coefficients, base + 4, seconds),
    z: evaluate(coefficients, base + 8, seconds),
    w: evaluate(coefficients, base + 12, seconds),
  });
  const fitted = read(AutoMovieGeometryCubicPieceOperations.cubicValue);
  const orient = (v: Float64Array, sign: number): IAutoMovieQuaternion => ({
    x: sign * v[0]!, y: sign * v[1]!, z: sign * v[2]!, w: sign * v[3]!,
  });
  const sign = endpoint && AutoMovieGeometryQuaternion.dot(fitted, orient(endpoint.values, 1)) < 0 ? -1 : 1;
  const q = endpoint ? orient(endpoint.values, sign) : fitted;
  const rate = endpoint ? orient(endpoint.rates, sign) : read(AutoMovieGeometryCubicPieceOperations.cubicRate);
  const square: number = AutoMovieGeometryQuaternion.dot(q, q);
  const back: IAutoMovieQuaternion = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
  const turnOf = (change: IAutoMovieQuaternion): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.multiply(change, back), 2 / square);
  const omega: IAutoMovieVector3 = turnOf(rate);
  const prior = read(AutoMovieGeometryCubicPieceOperations.cubicAcceleration);
  const alpha = inertia === null ? { x: 0, y: 0, z: 0 } : freeTurning(AutoMovieGeometryQuaternion.normalize(q), omega, inertia);
  // q'' q^-1 has vector part alpha / 2 + r omega. Its scalar part is
  // free. Keep that of the fit unless a resting edge can stand exactly.
  const spin = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(alpha, 0.5), omega, AutoMovieGeometryQuaternion.dot(rate, q) / square);
  const atRest = rate.x === 0 && rate.y === 0 && rate.z === 0 && rate.w === 0;
  const radial = atRest && 2 * Math.sqrt(AutoMovieGeometryQuaternion.dot(prior, prior) / square) <= most
    ? 0 : AutoMovieGeometryQuaternion.dot(prior, q) / square;
  const acceleration = AutoMovieGeometryQuaternion.multiply({ ...spin, w: radial }, q);
  const difference = {
    x: acceleration.x - prior.x, y: acceleration.y - prior.y,
    z: acceleration.z - prior.z, w: acceleration.w - prior.w,
  };
  const size = 2 * Math.sqrt(AutoMovieGeometryQuaternion.dot(difference, difference) / square);
  return size > 0 && size <= most
    ? { difference, acceleration, release: seconds > 0 ? { q, rate } : null }
    : null;
}

/** Euler's `α = -I⁻¹ (ω × I ω)` of a body on which no moment acts, in the axes of the world. */
function freeTurning(
  rotation: IAutoMovieQuaternion,
  omega: IAutoMovieVector3,
  inertia: Float64Array,
): IAutoMovieVector3 {
  const xx: number = inertia[0]!;
  const yy: number = inertia[1]!;
  const zz: number = inertia[2]!;
  const yz: number = inertia[3]!;
  const zx: number = inertia[4]!;
  const xy: number = inertia[5]!;
  const own: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), omega);
  const { x, y, z } = AutoMovieGeometryVector3.cross(
    {
      x: xx * own.x + xy * own.y + zx * own.z,
      y: xy * own.x + yy * own.y + yz * own.z,
      z: zx * own.x + yz * own.y + zz * own.z,
    },
    own,
  );
  // The adjugate of the symmetric inertia.
  const c00: number = yy * zz - yz * yz;
  const c01: number = zx * yz - xy * zz;
  const c02: number = xy * yz - yy * zx;
  const c11: number = xx * zz - zx * zx;
  const c12: number = xy * zx - xx * yz;
  const c22: number = xx * yy - xy * xy;
  return AutoMovieGeometryQuaternion.rotateVector(
    rotation,
    AutoMovieGeometryVector3.scale(
      {
        x: c00 * x + c01 * y + c02 * z,
        y: c01 * x + c11 * y + c12 * z,
        z: c02 * x + c12 * y + c22 * z,
      },
      1 / (xx * c00 + xy * c01 + zx * c02),
    ),
  );
}

/**
 * A rounded midpoint can divide a piece into unequal lengths a and b. For zero change in
 * value and rate across the piece, the endpoint accelerations must satisfy a g₀ = b g₁.
 * Their linear interpolants meet at -2 a g₀ / (a + b). These make both integrals vanish.
 */
function writeHalves(
  target: Float64Array,
  to: number,
  source: Float64Array,
  from: number,
  half: number,
  remaining: number,
  { difference, acceleration, release }: IChange,
): void {
  for (const [part, axis] of (["x", "y", "z", "w"] as const).entries()) {
    const base: number = from + 4 * part;
    const g: number = difference[axis];
    const first = release ? g * (remaining / half) : g;
    const last = release ? g : g * (half / remaining);
    const middle = half === remaining ? -g : -2 * first * (half / (half + remaining));
    const left: number = to + 4 * part;
    target[left] = source[base]!;
    target[left + 1] = source[base + 1]!;
    target[left + 2] = release ? source[base + 2]! + first / 2 : acceleration[axis] / 2;
    target[left + 3] = source[base + 3]! + (middle - first) / (6 * half);
    const right: number = left + 16;
    target[right + 3] = source[base + 3]! + (last - middle) / (6 * remaining);
    if (release) {
      // Solve in reverse order of the cubic readers. Evaluating a zero
      // endpoint then cancels the very same term, even at a rounded cut.
      const d = target[right + 3]!;
      const c = (acceleration[axis] - 6 * d * remaining) / 2;
      const b = release.rate[axis] - (3 * d * remaining + 2 * c) * remaining;
      target[right + 2] = c;
      target[right + 1] = b;
      target[right] = release.q[axis] - ((d * remaining + c) * remaining + b) * remaining;
    } else {
      target[right] = AutoMovieGeometryCubicPieceOperations.cubicValue(target, left, half);
      target[right + 1] = AutoMovieGeometryCubicPieceOperations.cubicRate(target, left, half);
      target[right + 2] = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(target, left, half) / 2;
    }
  }
}
