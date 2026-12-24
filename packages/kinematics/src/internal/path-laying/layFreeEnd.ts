import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IWayPart } from "./IWayPart";
import type { IWayState } from "./IWayState";
import { bendingOf } from "./bendingOf";
import { crossStates } from "./crossStates";
import { standAt } from "./standAt";
import { tellWay } from "./tellWay";
import { turnBetween } from "./turnBetween";
import { turnByStep } from "./turnByStep";

/**
 * Lay the way of an end that leaves along one direction and arrives along another.
 *
 * It is straight up to its first clearance and from its last one on. Of all ways of five
 * cubics with these straight pieces it has the least integral of the squared second
 * derivative: over the speeds at both clearances by one small linear system, over the
 * times at which they are passed by a search. Without a straight piece at an end it leaves
 * or arrives with the eased step. Its attitude turns about one axis by that step. An end that
 * arrives where it left turns on the spot.
 *
 * @param tolerance Greatest error of the attitude, degrees.
 * @param findings Gets a way on which nothing moves.
 *
 * @reference IHMC open robotics software 4d2cfccb (Apache-2.0), `TwoWaypointSwingGenerator` and `MultiCubicSpline1DSolver`: a swing through two waypoints by cubics with the least integral of the squared acceleration. The method alone, no code. Departure: the speeds at the waypoints keep the straight pieces straight, and the times are found with the same integral and not stated.
 */
export function layFreeEnd(
  { from, to, seconds, leaves, arrives }: AutoMovieKinematicsPathLaying.IFree,
  tolerance: number,
  findings: StagedFinding[],
): IAutoMovieStagingResult<{ readonly place: IWayPart; readonly attitude: IAutoMovieStagedCurve }> {
  const list = ({ x, y, z }: IAutoMovieVector3): readonly number[] => [x, y, z];
  const step = AutoMovieKinematicsEasedStep.shape({
    peak: 0.5,
    meets: { type: "share", share: 1 },
  });
  if (!step.success) return step;
  const cross = crossStates(step.value.bends);
  const zero: readonly number[] = [0, 0, 0];
  const ends = [from, to].map((end) => ({
    value: list(end.at.position),
    slope: end.rate && seconds !== null
      ? list(end.rate).map((value) => value * seconds)
      : zero,
  }));
  const [begin, end] = [ends[0]!, ends[1]!];
  // The way goes on along this direction at each clearance.
  const first = leaves && leaves.distance > 0 ? list(leaves.direction) : null;
  const last = arrives && arrives.distance > 0 ? list(arrives.direction) : null;
  const clear: readonly number[] = first
    ? begin.value.map((value, c) => value + leaves!.distance * first[c]!)
    : begin.value;
  const near: readonly number[] = last
    ? end.value.map((value, c) => value - arrives!.distance * last[c]!)
    : end.value;

  /** The cubic of a straight piece, and the state in which the middle takes it over. */
  const straight = (
    at: readonly [number, number], a: Pick<IWayState, "value" | "slope">, b: Pick<IWayState, "value" | "slope">, side: 0 | 1,
  ): readonly [IWayPart, IWayState] => {
    const length: number = at[1] - at[0];
    const coefficients: Float64Array = new Float64Array(12);
    for (let c: number = 0; c < 3; ++c)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * c, length, a.value[c]!, a.slope[c]!, b.value[c]!, b.slope[c]!);
    const bend: readonly number[] = [0, 1, 2].map((c) =>
      AutoMovieGeometryCubicPieceOperations.cubicAcceleration(
        coefficients,
        4 * c,
        side * length,
      ),
    );
    return [
      { times: at, coefficients: [...coefficients] },
      { ...(side === 1 ? b : a), bend },
    ];
  };
  const write = (
    shares: readonly [number, number],
    speeds: readonly [number, number],
  ): IWayPart => {
    const head = first &&
      straight([0, shares[0]], begin, { value: clear, slope: first.map((
      value,
    ) => speeds[0] * value) }, 1);
    const tail = last &&
      straight([shares[1], 1], { value: near, slope: last.map((
      value,
    ) => speeds[1] * value) }, end, 0);
    const middle: IWayPart = cross(
      shares[0],
      shares[1],
      head ? head[1] : { ...begin, bend: zero },
      tail ? tail[1] : { ...end, bend: zero },
    );
    return {
      times: [...(head ? [0] : []), ...middle.times, ...(tail ? [1] : [])],
      coefficients: [
        ...(head ? head[0].coefficients : []),
        ...middle.coefficients,
        ...(tail ? tail[0].coefficients : []),
      ],
    };
  };
  const size: number = [[begin.value, clear], [clear, near], [near, end.value]].reduce(
    (sum, [a, b]) => sum + Math.sqrt(a!.reduce((square, value, c) => square + (b![c]! - value) ** 2, 0)),
    0,
  );
  const four = ({ x, y, z, w }: IAutoMovieQuaternion): readonly number[] => [
    x,
    y,
    z,
    w,
  ];
  const [turn, next] = [four(from.at.rotation), four(to.at.rotation)];
  const turned: IWayPart = turnByStep(
    turn,
    next,
    0,
    1,
    step.value.bends,
    tolerance,
  );
  const complete = (place: IWayPart): ReturnType<typeof layFreeEnd> => ({
    success: true,
    value: {
      place,
      attitude: {
        kind: "attitude",
        width: 4,
        times: Float64Array.from(turned.times),
        coefficients: Float64Array.from(turned.coefficients),
      },
    },
  });
  if (
    size === 0 &&
    [...begin.slope, ...end.slope].every((value) => value === 0)
  ) {
    if (turnBetween(turn, next) <= tolerance)
      findings.push(tellWay({
        kind: "missing",
        value: 0,
        expected: "Two places or attitudes that differ, or a direction with a distance",
        reason: "The end arrives where it left and is lifted nowhere, so it stays there.",
        fix: "Leave the movement out, or state how far it leaves.",
      }, [], "warning"));
    return complete(standAt(begin.value, 0).place);
  }

  /** The bending is quadratic in both speeds, so six values tell its least one. */
  const settle = (shares: readonly [number, number]): IWayPart => {
    const cost = (a: number, b: number): number => bendingOf(
      write(shares, [a * size, b * size]),
    );
    const [none, plusA, minusA, plusB, minusB, both] = [
      cost(0, 0),
      cost(1, 0),
      cost(-1, 0),
      cost(0, 1),
      cost(0, -1),
      cost(1, 1),
    ];
    const [slopeA, slopeB] = [(plusA - minusA) / 2, (plusB - minusB) / 2];
    const [aa, bb] = [plusA + minusA - 2 * none, plusB + minusB - 2 * none];
    const ab: number = both - none - slopeA - slopeB - (aa + bb) / 2;
    if (!first) return write(shares, [0, last ? (-slopeB / bb) * size : 0]);
    if (!last) return write(shares, [(-slopeA / aa) * size, 0]);
    const determinant: number = aa * bb - ab * ab;
    return write(shares, [
      ((ab * slopeB - bb * slopeA) / determinant) * size,
      ((ab * slopeA - aa * slopeB) / determinant) * size,
    ]);
  };
  let shares: readonly [number, number] = [first ? 0.25 : 0, last ? 0.75 : 1];
  for (let round: number = 0; round < SEARCH_ROUNDS; ++round) {
    const [, high] = shares;
    if (first)
      shares =
        [AutoMovieGeometryMath.bracketedMinimum((at) => bendingOf(settle([at, high])), LEAST_SHARE, high - LEAST_SHARE, SEARCH_WIDTH).at, high];
    const [low] = shares;
    if (last)
      shares =
        [low, AutoMovieGeometryMath.bracketedMinimum((at) => bendingOf(settle([low, at])), low + LEAST_SHARE, 1 - LEAST_SHARE, SEARCH_WIDTH).at];
  }

  return complete(settle(shares));
}

/** Least share of the time for a straight piece and for what lies between both. */
const LEAST_SHARE = 0.02;

/** Width of the search for a share. The bending is flat at its least value. */
const SEARCH_WIDTH = 0.003;

/** Times that both shares are searched in turn. */
const SEARCH_ROUNDS = 3;
