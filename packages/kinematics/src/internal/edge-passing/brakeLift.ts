import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { readTerm } from "../approach-laying/readTerm";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { IEdgeLift } from "./IEdgeLift";
import type { ILiftedKnot } from "./ILiftedKnot";

/**
 * Lead a freely turning chain into one clearance point without having
 * to accelerate again on the way from that point to rest.
 *
 * A Hermite segment with secant m, arriving at rest, has accelerations
 * (6m - 4v)/h and (2v - 6m)/h. At 3m/2 braking starts at zero, at 2m
 * it is constant. Use the approach speed within these bounds. A change
 * of rate alone would introduce a corner in acceleration. Two earlier
 * cubics carry the change with continuous acceleration at their join
 * and at the lift, leaving the approach before them untouched.
 *
 * A shared constraint, a rate limit or another bend during braking
 * needs the ordinary constrained join.
 */
export function brakeLift(
  { staging }: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  { interval: { start, end }, second, edge, lasts }: IEdgeLift,
  { knot, below }: ILiftedKnot,
): readonly ISolvedKnot[] | null {
  const moved = unknowns[0];
  if (edge !== "begin" || lasts || knot.before || knot.second !== second ||
    !moved || unknowns.length !== 1 || moved.root || moved.coordinates.length < 2 ||
    knot.asked.some((part) => part.statements.some((index) => index < staging.statements.length))) return null;
  const h = end - second;
  const begin = second - h;
  const middle = begin + h / 2;
  if (begin <= start || middle <= begin || second <= middle || end <= second) return null;
  const { body, coordinates } = moved;
  const { rig, id } = staging.bodies[body]!;
  const original = below.bodies.find((one) => one.body === body);
  const lifted = knot.pose.bodies.find((one) => one.body === body);
  const source = pieces.find((one) => one.body === body &&
    one.interval.start <= start && end <= one.interval.end);
  if (!original?.rates || !lifted?.rates || !source) return null;
  const copy = () => ({ ...lifted, values: lifted.values.slice(), rates: lifted.rates!.slice() });
  const first = copy();
  const next = copy();
  const last = copy();
  let needed = false;
  const added = new Float64Array(4);
  const span = second - start;
  for (const axis of coordinates) {
    const curve = source.coordinates[axis];
    const { unit, least, most } = rig.coordinates[axis]!;
    if (unit !== "deg" || most - least >= 360 || !curve || curve.repeats) return null;
    const limits = coordinateLimits(id, rig, axis);
    if (limits.speed || limits.acceleration) return null;
    const left = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, second, "left");
    const right = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, second, "right");
    if (left.outside || right.outside || curve.times[right.piece + 1]! < end) return null;
    const [to, stop] = readTerm(curve, end, "left");
    const at = lifted.values[axis]!;
    const mean = (to - at) / h;
    const rate = lifted.rates[axis]!;
    const [from] = readTerm(curve, start, "right");
    if (rate * mean <= 0 || Math.abs(stop) > Math.abs(mean) ||
      Math.abs(stop * h) > AutoMovieGeometryMath.pow(2, -40) * Math.abs(to - from)) return null;
    const lift = at - original.values[axis]!;
    const change = rate - original.rates[axis]!;
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(added, 0, span, 0, 0, lift, change);
    for (const [time, pose] of [[begin, first], [middle, next]] as const) {
      const [value, speed] = readTerm(curve, time, "right");
      pose.values[axis] = value + AutoMovieGeometryCubicPieceOperations.cubicValue(added, 0, time - start);
      pose.rates[axis] = speed + AutoMovieGeometryCubicPieceOperations.cubicRate(added, 0, time - start);
    }
    const enters = first.rates[axis]! / mean;
    if (enters <= 0) return null;
    if (rate / mean < 1.5) needed = true;
    const v = Math.sign(mean) * Math.max(Math.abs((3 * mean - stop) / 2),
      Math.min(Math.abs(2 * mean - stop), Math.abs(first.rates[axis]!)));
    const before = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve.coefficients, 4 * left.piece, left.seconds) +
      AutoMovieGeometryCubicPieceOperations.cubicAcceleration(added, 0, span);
    const after = (6 * mean - 4 * v - 2 * stop) / h;
    const delta = v - rate;
    // The two added cubics have zero values at their outer ends and
    // rates 0 and delta. Matching their accelerations fixes the middle
    // rate. The acceleration at the far end then fixes its value.
    const a = middle - begin;
    const b = second - middle;
    const share = a / (a + b);
    const offset = ((after - before) * b * b - (4 - share) * delta * b) * share / 3;
    next.values[axis] = next.values[axis]! + offset;
    next.rates[axis] = next.rates[axis]! + 1.5 * offset * (b - a) / (a * b) - delta * share / 2;
    last.rates[axis] = v;
    if (next.values[axis]! < least || next.values[axis]! > most) return null;
    if (!advances(curve, axis, mean, begin, first, middle, next) ||
        !advances(curve, axis, mean, middle, next, second, last)) return null;
  }
  if (!needed) return null;
  const withBody = (pose: IAutoMovieResolvedPose.IBody): IAutoMovieResolvedPose => ({
    bodies: knot.pose.bodies.map((one) => one.body === body ? pose : one),
  });
  return [
    { second: begin, pose: withBody(first), asked: [], parts: [] },
    { second: middle, pose: withBody(next), asked: [], parts: [] },
    { ...knot, pose: withBody(last) },
  ];
}

/** Check the actual sum, including every internal extremum of its velocity. */
function advances(
  curve: IAutoMovieStagedCurve,
  axis: number,
  mean: number,
  start: number,
  from: IAutoMovieResolvedPose.IBody,
  end: number,
  to: IAutoMovieResolvedPose.IBody,
): boolean {
  const [a, u] = readTerm(curve, start, "right");
  const [b, v] = readTerm(curve, end, "left");
  const delta = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(delta, 0, end - start,
    from.values[axis]! - a, from.rates![axis]! - u, to.values[axis]! - b, to.rates![axis]! - v);
  const first = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, start, "right");
  if (first.outside) return false;
  for (let i = first.piece; curve.times[i]! < end; ++i) {
    const begin = curve.times[i]!;
    const left = Math.max(start, begin);
    const right = Math.min(end, curve.times[i + 1]!);
    if (left >= right) return false;
    const rate = (at: number) => AutoMovieGeometryCubicPieceOperations.cubicRate(curve.coefficients, i * 4, at - begin) +
      AutoMovieGeometryCubicPieceOperations.cubicRate(delta, 0, at - start);
    const initial = rate(left);
    const keepsOn: boolean = initial * mean > 0 && rate(right) * mean > 0;
    if (!keepsOn) return false;
    if (left > start && curve.coefficients[i * 4] !==
      AutoMovieGeometryCubicPieceOperations.cubicValue(curve.coefficients, (i - 1) * 4, left - curve.times[i - 1]!)) return false;
    const slope = AutoMovieGeometryCubicPieceOperations.cubicAcceleration(curve.coefficients, i * 4, left - begin) +
      AutoMovieGeometryCubicPieceOperations.cubicAcceleration(delta, 0, left - start);
    const jerk = 6 * (curve.coefficients[i * 4 + 3]! + delta[3]!);
    if (jerk * mean > 0) {
      const dt = -slope / jerk;
      if (0 < dt && dt < right - left && (initial + dt * (slope + dt * jerk / 2)) * mean <= 0) return false;
    }
  }
  return true;
}
