import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAttitudeAlong,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";
import { multiplyBounds } from "../path-playing/multiplyBounds";
import { HALF_EASED_STEP } from "../path-timing/HALF_EASED_STEP";
import { trackPiece } from "../path-timing/trackPiece";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ICurveState } from "./ICurveState";
import type { IExactCurve } from "./IExactCurve";
import type { IFollower } from "./IFollower";
import type { IHeading } from "./IHeading";
import type { IWayPart } from "./IWayPart";
import { boundDirection } from "./boundDirection";
import { boundPolynomial } from "./boundPolynomial";
import { boundTurn } from "./boundTurn";
import { boundUnit } from "./boundUnit";
import { carryUpright } from "./carryUpright";
import { faceAlong } from "./faceAlong";
import { faceFrame } from "./faceFrame";
import { findSteep } from "./findSteep";
import { fitTurns } from "./fitTurns";
import { headOn } from "./headOn";
import { listStands } from "./listStands";
import { refuseWay } from "./refuseWay";
import { tellWay } from "./tellWay";
import { turnByStep } from "./turnByStep";

/**
 * Turn a frame with the direction of its way, with its upright axis nearest to the up
 * direction.
 *
 * Its four numbers are a spline of their own through the exact attitudes at the knots of
 * the way, with more of them until the derivatives of the exact attitude prove the tolerance
 * between them. Where the way runs along its up direction no axis is nearest to it, and the upright
 * axis is carried by the least turn. Where the way stands the frame turns from the direction in
 * which it came to the next one by the eased step.
 *
 * @param way A way whose direction jumps at a stand only.
 * @param start The attitude at the begin. A way that never moves keeps it, and one that is
 *   steep from begin to end takes its upright axis.
 * @param findings Gets an upright axis that was assumed, and an attitude that it can miss.
 * @param work Charged the numbers of the way before they are read, and each spline of the attitude.
 */
export function turnAlong(
  way: IAutoMovieStagedCurve,
  { axis, upright }: IAutoMovieStagingAttitudeAlong,
  start: IAutoMovieQuaternion,
  { backward, up }: Pick<IFollower, "backward" | "up">,
  tolerance: number,
  findings: StagedFinding[],
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  work?.debit("operations", way.coefficients.length);
  const V = AutoMovieGeometryVector3;
  const Q = AutoMovieGeometryQuaternion;
  const forward: IAutoMovieVector3 = V.normalize(axis);
  const stated: IAutoMovieVector3 = V.cross(upright, forward);
  const lies: boolean = V.length(stated) <= ALONG;
  if (lies)
    findings.push(tellWay({
      kind: "conflict",
      value: null,
      expected: "An upright axis across the forward one",
      reason: "The axis that stays upright lies along the one that points forward, so it tells no attitude. The first of the frame's own +Y, +Z and +X that lies across it stays upright.",
      fix: "State an upright axis across the forward one.",
    }, ["course", "attitude", "upright"]));
  const across: IAutoMovieVector3 = lies
    ? [{ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((one) => V.cross(one, forward)).find((
      one,
    ) => V.length(one) > 0.5)!
    : stated;
  const left: IAutoMovieVector3 = V.normalize(across);
  /** The upright axis of the frame that is across its forward one. */
  const upward: IAutoMovieVector3 = V.cross(forward, left);
  const own: IAutoMovieQuaternion = Q.inverse(
    AutoMovieGeometryMath.quaternionFromBasis(left, upward, forward),
  );
  const list = ({ x, y, z, w }: IAutoMovieQuaternion): readonly number[] => [
    x,
    y,
    z,
    w,
  ];
  const least: number = AutoMovieGeometryMath.sin(
    AutoMovieGeometryMath.radians(Math.min(STEEPEST, tolerance)),
  );
  const stands: readonly boolean[] = listStands(way);
  const [entry, exit]: readonly [number, number] = [
    way.times[0]!,
    way.times.at(-1)!,
  ];
  if (stands.every((stand) => stand))
    return { success: true, value: { kind: "attitude", width: 4, times: Float64Array.of(entry, exit), coefficients: Float64Array.from(list(start).flatMap((
      value,
    ) => [value, 0, 0, 0])) } };

  const times: number[] = [entry];
  const coefficients: number[] = [];
  /** Whether knots that lie too near to each other left a stretch without a spline. */
  let unresolved: boolean = false;
  const append = (part: IWayPart): void => {
    if (part.unresolved) unresolved = true;
    for (let i = 1; i < part.times.length; ++i) times.push(part.times[i]!);
    for (const value of part.coefficients) coefficients.push(value);
  };
  let known: readonly number[] | null = null;
  let waiting: number | null = null;
  for (let first: number = 0; first < stands.length; ++first) {
    if (stands[first]) {
      waiting ??= way.times[first]!;
      continue;
    }
    let last: number = first;
    while (last + 1 < stands.length && !stands[last + 1]) ++last;
    const steep: readonly (readonly [number, number])[] = up
      ? []
      : findSteep(way, first, last, least);
    const [from, to]: readonly [number, number] = [
      way.times[first]!,
      way.times[last + 1]!,
    ];
    const face: IExactCurve = follow(from, to, steep, known ?? list(start));
    const knots: readonly number[] = [...new Set([...way.times.subarray(first, last + 2), ...steep.flat()])].sort(
      (a, b) => a - b,
    );
    if (waiting !== null) {
      const begin: readonly number[] = face.read(from, middleOf(from, knots[1]!)).value;
      append(
        turnByStep(
          known ?? begin,
          begin,
          waiting,
          from,
          HALF_EASED_STEP.bends,
          tolerance,
          findings,
          work,
        ),
      );
      if (unresolved) return refuse();
      known = endOf();
      waiting = null;
    }
    const restAtBegin: boolean = first > 0 ||
      headOn(way, first, 0, "right", backward).rests > 0;
    const restAtEnd: boolean = last + 1 < stands.length ||
      headOn(way, last, way.times[last + 1]! - way.times[last]!, "left", backward).rests > 0;
    append(fitTurns(
      face,
      knots,
      [restAtBegin, restAtEnd],
      known,
      tolerance,
      findings,
      work,
    ));
    if (unresolved) return refuse();
    known = endOf();
    first = last;
  }
  if (waiting !== null)
    append(turnByStep(known!, known!, waiting, exit, HALF_EASED_STEP.bends, tolerance, findings, work));
  return {
    success: true,
    value: {
      kind: "attitude",
      width: 4,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
  };

  function refuse(): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
    return refuseWay("AutoMovieKinematicsPathLaying.lay", {
      kind: "undecided", value: null, expected: "Knots of the way that have a spline through them",
      reason: "Two knots of the way lie so near to each other that no attitude can be written between them.",
      fix: "Lengthen the shortest interval of the way.",
    }, ["course", "attitude"]);
  }

  /** The attitude at the end of what is laid so far. */
  function endOf(): readonly number[] {
    const cubics: readonly number[] = coefficients.slice(-16);
    const length: number = times.at(-1)! - times.at(-2)!;
    return [0, 1, 2, 3].map((c) =>
      cubics.slice(4 * c, 4 * c + 4).reduceRight(
        (sum, one) => sum * length + one,
        0,
      ),
    );
  }

  /** The exact attitude on the pieces between two stands. */
  function follow(
    begin: number, end: number, steep: readonly (readonly [from: number, to: number])[], before: readonly number[],
  ): IExactCurve {
    const head = (at: number, toward: number): IHeading => {
      const piece: number = trackPiece(way.times, toward);
      return headOn(way, piece, at - way.times[piece]!, toward > at ? "right" : "left", backward);
    };
    const [bx, by, bz, bw]: readonly number[] = before;
    const former: IAutoMovieQuaternion = Q.normalize({
      x: bx!,
      y: by!,
      z: bz!,
      w: bw!,
    });
    const baseForward: IAutoMovieVector3 = Q.rotateVector(former, forward);
    const baseUpright: IAutoMovieVector3 = Q.rotateVector(former, upward);
    /** The upright axis across a direction that is the least turn away from the attitude before. */
    const nearestUp = (ahead: IAutoMovieVector3): IAutoMovieVector3 => {
      const nearer: IAutoMovieQuaternion = AutoMovieGeometryMath.rotationBetween(
        baseForward,
        ahead,
      );
      const turned: IAutoMovieVector3 = Q.rotateVector(nearer, baseUpright);
      const projected: IAutoMovieVector3 = V.addScaled(turned, ahead, -V.dot(turned, ahead));
      if (V.length(projected) > ALONG) return V.normalize(projected);
      const across: IAutoMovieVector3 | undefined = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]
        .map((one) => V.cross(one, ahead))
        .find((one) => V.length(one) > ALONG);
      return V.normalize(across ?? { x: 1, y: 0, z: 0 });
    };
    const aligned = carryUpright(baseForward, baseForward, 0, 1, baseUpright, null);
    const carried = steep.map(([from, to]) => {
      const middle: number = middleOf(from, to);
      const [enters, leaves]: readonly [IHeading, IHeading] = [head(from, middle), head(to, middle)];
      const nearest = (heading: IHeading, at: number): IAutoMovieVector3 => faceAlong(heading, at, middle, { own, up })!.upright;
      if (from > begin)
        return {
          from,
          to,
          axis: carryUpright(enters.ahead, leaves.ahead, from, to, nearest(enters, from), to < end ? nearest(leaves, to) : null),
        };
      if (to < end)
        return { from, to, axis: carryUpright(leaves.ahead, enters.ahead, to, from, nearest(leaves, to), null) };
      // Nothing beside the stretch tells an attitude, so it is the least turn from the one before.
      return { from, to, axis: carryUpright(enters.ahead, leaves.ahead, from, to, nearestUp(enters.ahead), null) };
    });
    const carriedAt = (at: number): (typeof carried)[number] | undefined =>
      carried.find(({ from, to }) => at >= from && at <= to);
    return {
      read: (at, toward): ICurveState => {
        const heading: IHeading = head(at, toward);
        const { ahead, change } = heading;
        const stretch = carriedAt(toward);
        if (stretch) {
          const { upright: axis, change: turning } = stretch.axis.read(heading, at);
          return faceFrame(ahead, change, axis, turning, own);
        }
        const facing = faceAlong(heading, at, toward, { own, up });
        if (facing && (!up || V.length(V.cross(up.read(at, toward).direction, ahead)) > ALONG)) return facing;
        if (V.dot(baseForward, ahead) >= 0) {
          const { upright: axis, change: turning } = aligned.read(heading, at);
          return faceFrame(ahead, change, axis, turning, own);
        }
        const nearest: IAutoMovieVector3 = nearestUp(ahead);
        return faceFrame(ahead, change, nearest, V.scale(ahead, -V.dot(change, nearest)), own);
      },
      bounds: (from, to) => {
        const middle: number = middleOf(from, to);
        const [terms, offset] = directionTerms(middle);
        const [low, high]: readonly [number, number] = [from - offset, to - offset];
        const ahead: Bounds | null = boundDirection(terms, low, high);
        if (ahead === null) return null;
        const stretch = carriedAt(middle);
        if (stretch) {
          const axis: Bounds = stretch.axis.bounds(ahead, from, to);
          return boundTurn([ahead, axis, multiplyBounds(axis, ahead)]);
        }
        const side: Bounds | "aligned" | null = up
          ? sideBounds(ahead, from, to)
          : boundDirection([terms[0]!, terms[2]!], low, high);
        if (side === "aligned") {
          if (!alignedDomain(terms, low, high, middle)) return null;
          const axis = aligned.bounds(ahead, from, to);
          return boundTurn([ahead, axis, multiplyBounds(axis, ahead)]);
        }
        return side && boundTurn([ahead, side, multiplyBounds(ahead, side)]);
      },
    };

    /** Whether the heading keeps the base forward within a right angle over the interval. */
    function alignedDomain(
      terms: readonly (readonly number[])[],
      low: number,
      high: number,
      middle: number,
    ): boolean {
      const local: number = middleOf(low, high);
      const value = (coeffs: readonly number[]): number =>
        coeffs.reduceRight((sum, coefficient) => sum * local + coefficient, 0);
      const raw: IAutoMovieVector3 = {
        x: value(terms[0] ?? []),
        y: value(terms[1] ?? []),
        z: value(terms[2] ?? []),
      };
      const sign: number = V.dot(head(middle, middle).ahead, raw) < 0 ? -1 : 1;
      const directions: readonly number[] = [baseForward.x, baseForward.y, baseForward.z];
      const dotTerms: number[] = [0, 0, 0];
      for (const [component, axis] of directions.entries())
        for (const [order, coefficient] of (terms[component] ?? []).entries())
          dotTerms[order] = (dotTerms[order] ?? 0) + sign * axis * coefficient;
      return boundPolynomial(dotTerms, low, high).least >= 0;
    }

    /** Sizes of the level axis across the way and across an up direction that changes along it. */
    function sideBounds(ahead: Bounds, from: number, to: number): Bounds | "aligned" | null {
      const outward: Bounds | null = up!.bounds(from, to);
      if (outward === null) return null;
      const level: Bounds = multiplyBounds(outward, ahead);
      const middle: number = middleOf(from, to);
      const at: number = V.length(V.cross(up!.read(middle, middle).direction, head(middle, middle).ahead));
      // Bounds are derivatives over the normalized interval, so the half interval is 1/2.
      const slack: number = level[1] * 0.5;
      if (at + slack <= ALONG) return "aligned";
      const least: number = at - slack;
      return least > ALONG
        ? boundUnit(level, multiplyBounds(level, level), least * least)
        : null;
    }

    /**
     * Coefficients of a vector along the speed on the piece that holds a parameter, and where that
     * piece begins. The distance from a rest at either end is taken out of the speed.
     */
    function directionTerms(
      at: number,
    ): readonly [terms: readonly (readonly number[])[], begins: number] {
      const piece: number = trackPiece(way.times, at);
      const [low, high]: readonly [number, number] = [way.times[piece]!, way.times[piece + 1]!];
      const [leaving, coming]: readonly [IHeading["rests"], IHeading["rests"]] = [
        head(low, at).rests,
        head(high, at).rests,
      ];
      const terms = [0, 1, 2].map((c): readonly number[] => {
        const offset: number = 4 * (3 * piece + c);
        const [slope, bend, third]: readonly [number, number, number] = [
          way.coefficients[offset + 1]!,
          2 * way.coefficients[offset + 2]!,
          3 * way.coefficients[offset + 3]!,
        ];
        if (leaving + coming >= 2) return [third];
        if (leaving === 1) return [bend, third];
        if (coming === 1) return [bend + third * (high - low), third];
        return [slope, bend, third];
      });
      return [terms, low];
    }
  }
}

function middleOf(from: number, to: number): number {
  return from + (to - from) / 2;
}

/** Greatest angle between the way and its up direction at which it counts as steep, degrees. */
const STEEPEST = 45;

/** Sine of the angle between two axes up to which they lie along each other. */
const ALONG = 1e-6;
