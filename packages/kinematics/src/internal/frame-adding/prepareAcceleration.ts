import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { channelOf } from "../joint-keeping/channelOf";
import type { ICubicEvidence } from "../least-work/ICubicEvidence";
import { coordinateFreedom } from "../least-work/coordinateFreedom";
import { cubicAllowance } from "../least-work/cubicAllowance";
import { cubicDerivative } from "../least-work/cubicDerivative";
import { looseCoordinates } from "../least-work/looseCoordinates";
import { rateAllowance } from "../least-work/rateAllowance";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import { curveEnd } from "../staged-motion/curveEnd";
import type { IAccelerationKey } from "./IAccelerationKey";
import type { IMeasuredLayers } from "./IMeasuredLayers";
import { accelerationConflict } from "./accelerationConflict";
import { prepareAccelerationAllowance } from "./prepareAccelerationAllowance";

/** A bound on one declared interval. Only the clock consumes its duration. */
interface IProof extends IAutoMovieMotionInterval {
  readonly type: "conflict";
  readonly certain?: number;
  readonly midpoint: boolean;
  readonly findings: readonly IPasses.IFinding[];
  readonly duration: IAskedDuration | null;
}

/** An open interval for the correction solver, with no infeasibility claim. */
interface IRefinement extends IAutoMovieMotionInterval {
  readonly type: "refine";
  readonly midpoint: boolean;
}

type IChoice = IProof | IRefinement;

/** The checked one-sided limits at a pair of required positions. */
interface ISegment {
  readonly maximum: number;
  readonly speed: number;
  readonly from: number;
  readonly leaves: number;
  readonly to: number;
  readonly arrives: number;
}

interface IPolynomial {
  readonly row: ICubicEvidence;
  readonly coefficients: Float64Array;
  readonly maximum: number;
  readonly speed: number;
}

// For any future affine acceleration whose endpoint magnitudes are at
// most M, |a(0)| + h |slope| is at most 3M. Use the checker's own scale.
const AFFINE_ROUNDING = cubicAllowance(Float64Array.of(1, 2, 0, 0), 1, 0);

/**
 * Match declarations to the actual checked stretches of a single coordinate.
 *
 * A key specifies the played value and rate. An addition need not slow down
 * with the clock, so a proof on the sum cannot retime the movement below it.
 * A drawing knot contributes to the allowance and continuity checks only.
 */
export function prepareAcceleration(
  timed: ITimed,
  movement: IMeasuredLayers,
  body: number,
  coordinate: number,
  keys: readonly IAccelerationKey[],
  stretches: readonly ICubicEvidence[],
  limit: IAutoMovieStagingOpponentLimit,
  jumps: ReadonlyMap<number, ReadonlySet<number>>,
): (second: number, interval: IAutoMovieMotionInterval) => IChoice | undefined {
  const { staging, schedule } = timed;
  const { rig } = staging.bodies[body]!;
  const { motion, unit } = rig.coordinates[coordinate]!;
  if (keys.length < 2 || motion === "channel" ||
    looseCoordinates(staging.bodies[body]!).has(coordinate)) return () => undefined;
  const cuts: number[] = [];
  for (const [at, bodies] of jumps)
    if (bodies.has(body)) cuts.push(at);
  for (const lock of movement.locks ?? [])
    if (lock.body === body && lock.coordinate === coordinate)
      cuts.push(lock.interval.start, lock.interval.end);
  cuts.sort((a, b) => a - b);
  let cut: number = 0;
  let piece: number = 0;
  let stretch: number = 0;
  const pairs: IProof[] = [];
  const acrossPins: IProof[] = [];
  const triples: IProof[] = [];
  const refinements: IRefinement[] = [];
  const time: number = staging.staging.tolerance.time;
  const allowance = prepareAccelerationAllowance(schedule.phases, limit.limit.value, time);
  const speedLimit: number | undefined =
    coordinateFreedom(rig, coordinate)?.speed ?? channelOf(rig, coordinate)?.speed;
  const additions = movement.added.parts.filter((part) => part.body === body && part.coordinate === coordinate);
  let polynomial: IPolynomial | undefined;
  // Several independent pins can lie within one checked polynomial.
  // The sweep advances in time, so only its last stretch can be shared.
  const read = (row: ICubicEvidence): IPolynomial => {
    if (polynomial?.row === row) return polynomial;
    const { start, seconds, coefficients } = row;
    const allowed: number = allowance(start, start + seconds);
    const nominal = limit.limit.value + allowed;
    const future = nominal === 0 || nominal === Infinity ? nominal
      : AutoMovieGeometryMath.adjacentFloat64(nominal, true) / (1 - AFFINE_ROUNDING);
    let speedBound: number = Infinity;
    if (speedLimit !== undefined) {
      const speedAllowed: number = rateAllowance(
        schedule.phases,
        { start, end: start + seconds },
        speedLimit,
        1,
        time,
      );
      const speedNominal: number = speedLimit + speedAllowed;
      const speedFuture: number = speedNominal === 0 || speedNominal === Infinity
        ? speedNominal
        : AutoMovieGeometryMath.adjacentFloat64(speedNominal, true) / (1 - AFFINE_ROUNDING);
      speedBound = Math.max(
        speedFuture,
        speedLimit + cubicAllowance(cubicDerivative(coefficients, 1), seconds, speedAllowed),
      );
    }
    polynomial = {
      row, coefficients,
      maximum: Math.max(future, limit.limit.value + cubicAllowance(cubicDerivative(coefficients, 2), seconds, allowed)),
      speed: speedBound,
    };
    return polynomial;
  };
  let rated: IAccelerationKey | undefined = keys[0]!.rate === null ? undefined : keys[0];
  let across: number = 0;
  let acrossSpeed: number = 0;
  let previous: ISegment | null = null;
  for (let index: number = 1; index < keys.length; ++index) {
    const right: IAccelerationKey = keys[index]!;
    const left: IAccelerationKey = keys[index - 1]!;
    const start: number = left.second;
    const end: number = right.second;
    while (cut < cuts.length && cuts[cut]! < start) ++cut;
    while (piece < movement.pieces.length &&
      (movement.pieces[piece]!.body !== body || movement.pieces[piece]!.interval.end <= start)) ++piece;
    while (stretch < stretches.length && stretches[stretch]!.start + stretches[stretch]!.seconds <= start) ++stretch;
    const own: IAutoMovieMotionInterval | undefined = movement.pieces[piece]?.interval;
    const fixed: boolean = left.rate !== null && right.rate !== null;
    const segment: ISegment | null = end <= start || (!fixed && keys.length < 3) ||
      (cut < cuts.length && cuts[cut]! <= end) || !own || own.start > start || own.end < end
      ? null
      : continuousMaximum(stretches, stretch, read, left, right);
    if (fixed && segment !== null) prove(left, right, segment.maximum, undefined, true, segment.speed);
    else if ((left.key !== null || right.key !== null || keys.length >= 3) && start < end)
      refinements.push({ type: "refine", start, end, midpoint: false });

    // Reuse each side of the middle key, including the allowance of every
    // drawing knot. A discontinuity invalidates only the crossing bounds.
    const continuous: boolean = previous !== null && segment !== null &&
      previous.to === segment.from && previous.arrives === segment.leaves;
    if (segment === null || (rated !== left && !continuous)) rated = undefined;
    else if (rated !== undefined) {
      across = Math.max(across, segment.maximum);
      acrossSpeed = Math.max(acrossSpeed, segment.speed);
    }
    if (right.rate !== null) {
      // A pin between two prescribed rates cannot remove their integral constraint.
      if (rated !== undefined && rated !== left) prove(rated, right, across, undefined, false, acrossSpeed);
      rated = right;
      across = 0;
      acrossSpeed = 0;
    }
    if (continuous) prove(keys[index - 2]!, right, Math.max(previous!.maximum, segment!.maximum), left);
    previous = segment;
  }
  // Each list has increasing starts and ends. A distant miss need only
  // visit intervals touching it, even on a long row of unrelated keys.
  return (second, interval) =>
    covering(pairs, second, interval) ??
    covering(acrossPins, second, interval) ??
    covering(triples, second, interval) ??
    covering(refinements, second, interval);

  function prove(
    left: IAccelerationKey, right: IAccelerationKey, maximum: number,
    middle?: IAccelerationKey, adjacent = true, speedMax?: number,
  ): void {
    const start: number = left.second;
    const end: number = right.second;
    const defer = (midpoint: boolean): void => {
      if (middle === undefined && adjacent)
        refinements.push({ type: "refine", start, end, midpoint });
    };
    const conflict = accelerationConflict(left, right, maximum, middle, speedMax);
    if (conflict === null) {
      if (middle !== undefined) return;
      // Equal end rates put the switch of the least-peak profile at the
      // midpoint, including equality at the acceleration limit.
      return defer(left.rate === right.rate);
    }
    // A keyed pace with one end at rest can already have a shorter
    // clock request from its weighted mean. Keep that request only
    // when the signed rate change independently requires at least that
    // much time at the nominal limit. Never scale a fixed terminal rate.
    if (conflict.bound === "rate change" && adjacent && left.statement === right.statement &&
      left.rate !== right.rate && (left.rate === 0 || right.rate === 0)) {
      const { statement } = staging.statements[left.statement]!;
      const distance: number = right.value - left.value;
      const h: number = end - start;
      const other: number = left.rate === 0 ? right.rate! : left.rate!;
      const target = limit.limit.value;
      const weighted = 2 * Math.abs(distance) / (h * h);
      const least = Math.sqrt(2 * Math.abs(distance) / target);
      if (statement.type === "keys" && statement.pace.type === "keyed" && target > 0 &&
        Math.abs(distance - other * h) <= Math.abs(distance) && weighted > maximum &&
        least > h + time && least < Infinity && AutoMovieGeometryMath.adjacentFloat64(least * target, true) <= conflict.required &&
        !additions.some((part) => part.curve.times[0]! < end && start < curveEnd(part.curve))) {
        pairs.push({
          type: "conflict", start, end, midpoint: false, findings: [],
          certain: weighted - target,
          duration: { statement: -1, bound: {
            from: left.moment, to: right.moment, least, most: Infinity, prefers: null, statement: null, limit,
          } },
        });
        return;
      }
    }
    const { bound, required, allowed } = conflict;
    const units: string = bound === "displacement" ? unit : `${unit}/s`;
    const sources: IAccelerationKey[] = middle === undefined ? [left, right] : [left, middle, right];
    const names: string = sources.map(({ statement, key }) =>
      `"${staging.statements[statement]!.statement.id}"${key === null ? "" : ` key ${key}`}`).join(", ");
    const findings: IPasses.IFinding[] = sources.map(({ statement, key, entry }) =>
      placeFinding(staging, statement, stagingFinding({
        kind: "conflict", severity: "warning",
        segments: key === null ? ["aim", "within"] : ["keys", key, "values", entry],
        value: required,
        expected: `At most ${allowed} ${units} for ${bound} on ${limit.body}.${limit.part}`,
        reason: `From ${start} s to ${end} s, ${names} require at least ${required} ${units} for ${bound}. With acceleration at most ${maximum} ${limit.limit.unit}, the upper bound is ${allowed} ${units}.`,
        fix: "Change the key values, their rates or their times.",
      })));
    const added: boolean = additions.some((part) =>
      part.curve.times[0]! < end && start < curveEnd(part.curve));
    // The lower bound uses the signed endpoint rates directly. A fixed-time
    // contradiction alone says nothing about the earliest possible arrival.
    const duration: IAskedDuration | null = !added && conflict.least !== null &&
      conflict.least > end - start + time
      ? {
          statement: -1,
          bound: {
            from: left.moment, to: right.moment, least: conflict.least,
            most: Infinity, prefers: null, statement: null, limit,
          },
        }
      : null;
    const list: IProof[] = middle !== undefined ? triples : adjacent ? pairs : acrossPins;
    list.push({ type: "conflict", start, end, midpoint: list === pairs && left.rate === right.rate, findings, duration });
  }
}

/** At a key use the side on which the measured miss lies. */
function covering(
  list: readonly IChoice[],
  second: number,
  { start, end }: IAutoMovieMotionInterval,
): IChoice | undefined {
  let low: number = 0;
  let high: number = list.length;
  while (low < high) {
    const middle: number = Math.floor((low + high) / 2);
    if (list[middle]!.end < second) low = middle + 1;
    else high = middle;
  }
  for (let index: number = low; index < list.length; ++index) {
    const choice: IChoice = list[index]!;
    if (choice.start > second) break;
    if (start === end || (start < choice.end && choice.start < end)) return choice;
  }
  return undefined;
}

/** Check the right start, left end and both sides of every interior seam. */
function continuousMaximum(
  stretches: readonly ICubicEvidence[],
  first: number,
  read: (row: ICubicEvidence) => IPolynomial,
  left: IAccelerationKey,
  right: IAccelerationKey,
): ISegment | null {
  let maximum: number = 0;
  let speedMaximum: number = 0;
  let next: number = left.second;
  let fromValue: number = left.value;
  let leaves: number = 0;
  let value: number | undefined;
  let rate: number | undefined;
  let valueBound: number = 0;
  let rateBound: number = 0;
  const at: Float64Array = new Float64Array(4);
  for (let index: number = first; index < stretches.length; ++index) {
    const row: ICubicEvidence = stretches[index]!;
    const { start, seconds } = row;
    const end: number = start + seconds;
    if (right.second <= start) break;
    const from: number = Math.max(start, left.second);
    if (next !== from || seconds <= 0) return null;
    const polynomial: IPolynomial = read(row);
    const { coefficients } = polynomial;
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(at, 0, coefficients, 0, from - start);
    if (value === undefined) {
      if (!matches(left, at)) return null;
      fromValue = at[0]!;
      leaves = at[1]!;
    } else if (
      Math.abs(value - at[0]!) > Math.max(valueBound, 16 * Number.EPSILON * Math.abs(at[0]!)) ||
      Math.abs(rate! - at[1]!) > Math.max(rateBound, 16 * Number.EPSILON * Math.abs(at[1]!))
    )
      return null;
    next = Math.min(end, right.second);
    const h: number = next - start;
    AutoMovieGeometryCubicPieceOperations.restartCubicPiece(at, 0, coefficients, 0, h);
    value = at[0]!;
    rate = at[1]!;
    const c0: number = Math.abs(coefficients[0]!);
    const c1: number = Math.abs(coefficients[1]!);
    const c2: number = Math.abs(coefficients[2]!);
    const c3: number = Math.abs(coefficients[3]!);
    const h2: number = h * h;
    // Bound binary64 Horner evaluation rounding error of restartCubicPiece at h (Higham Ch. 5).
    valueBound = 16 * Number.EPSILON * (c0 + c1 * h + c2 * h2 + c3 * h2 * h);
    rateBound = 16 * Number.EPSILON * (c1 + 2 * c2 * h + 3 * c3 * h2);
    maximum = Math.max(maximum, polynomial.maximum);
    speedMaximum = Math.max(speedMaximum, polynomial.speed);
    if (next === right.second) {
      if (!matches(right, at)) return null;
      // A stretch too short for the allowance to fit in binary64 supplies no bound.
      if (maximum === Infinity) return null;
      return {
        maximum: maximum === 0 ? 0 : AutoMovieGeometryMath.adjacentFloat64(maximum, true),
        speed: speedMaximum === 0 || speedMaximum === Infinity
          ? speedMaximum
          : AutoMovieGeometryMath.adjacentFloat64(speedMaximum, true),
        from: fromValue, leaves, to: value, arrives: rate,
      };
    }
  }
  return null;
}

function matches(key: IAccelerationKey, at: Float64Array): boolean {
  if (key.rate !== null && at[1] !== key.rate) return false;
  const high: number = Math.max(at[0]!, key.value);
  const low: number = Math.min(at[0]!, key.value);
  const distance: number = high - low;
  if (distance !== key.tolerance) return distance < key.tolerance;
  // Recover the residual of the subtraction only on the rounded boundary.
  const part: number = high - distance;
  return (high - (distance + part)) + (part - low) <= 0;
}
