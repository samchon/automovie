import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { AutoMovieKinematicsPathLaying } from "../../services/AutoMovieKinematicsPathLaying";
import { ROOT_CLOSENESS } from "../path-timing/ROOT_CLOSENESS";
import { readEasedStep } from "../path-timing/readEasedStep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IWayPart } from "./IWayPart";
import type { IWayState } from "./IWayState";
import { crossStates } from "./crossStates";
import { standAt } from "./standAt";
import { tellWay } from "./tellWay";
import { turnBetween } from "./turnBetween";
import { turnByStep } from "./turnByStep";

/**
 * Lay the way of an end that leaves along one direction and arrives along another.
 *
 * It is straight up to its first clearance and from its last one on, and passes both at a
 * speed. The eased step runs from place to place over the length of these three lines, and
 * tells the share of the time at each clearance. The speed there is the harmonic mean of
 * those on both sides, so the way does not halt there, and it rises beyond the clearance
 * while it bends over. Without a straight piece at an end it leaves or arrives
 * with the eased step. Its attitude turns about one axis by that step. An end that arrives
 * where it left turns on the spot.
 *
 * @param tolerance Greatest error of the attitude, degrees.
 * @param findings Gets a way on which nothing moves.
 *
 * @reference [IHMC open robotics software](https://github.com/ihmcrobotics/ihmc-open-robotics-software): a swing through two waypoints by cubics. The method alone.
 * @reference [F. N. Fritsch and J. Butland, A method for constructing local monotone piecewise cubic interpolants](https://doi.org/10.1137/0905021): the harmonic mean of two slopes.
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
  if (seconds !== null) {
    const V = AutoMovieGeometryVector3;
    for (const [field, leg, rate] of [
      ["leaves", leaves, from.rate],
      ["arrives", arrives, to.rate],
    ] as const) {
      if (!leg || leg.distance <= 0 || !rate) continue;
      const across = V.length(V.cross(rate, leg.direction));
      if (
        V.dot(rate, leg.direction) >= 0 &&
        across <= 8 * Number.EPSILON * V.length(rate)
      )
        continue;
      findings.push(tellWay({
        kind: "conflict",
        value: V.length(rate),
        expected: "A velocity along the stated straight segment",
        reason: "The end velocity points away from the straight segment. The curve keeps the velocity and leaves the segment.",
        fix: "Align the velocity with the direction or omit the straight segment.",
      }, ["course", field]));
    }
  }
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
  const [rise, across, fall]: readonly number[] = [[begin.value, clear], [clear, near], [near, end.value]].map(
    ([a, b]) =>
      Math.sqrt(
        a!.reduce((square, value, c) => {
          const delta = b![c]! - value;
          return square + delta * delta;
        }, 0),
      ),
  );
  const size: number = rise! + across! + fall!;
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

  /** The share of the time at which the eased step has gone some of the metres. */
  const shareAt = (metres: number): number => AutoMovieGeometryMath.bracketedBisection(
    (share) => readEasedStep(step.value, share)[0] * size >= metres,
    1,
    0,
    ROOT_CLOSENESS,
  );
  const lifted: number = first
    ? Math.min(1 - 2 * LEAST_SHARE, Math.max(LEAST_SHARE, shareAt(rise!)))
    : 0;
  const lowered: number = last
    ? Math.min(
        1 - LEAST_SHARE,
        Math.max(lifted + LEAST_SHARE, shareAt(size - fall!)),
      )
    : 1;
  const pace: number = across! / (lowered - lifted);
  /** The speed at a clearance, between that of its straight piece and that behind it. */
  const speedOf = (beside: number): number => pace === 0
    ? 0
    : 2 / (1 / beside + 1 / pace);
  return complete(
    write(
      [lifted, lowered],
      [
        first ? speedOf(rise! / lifted) : 0,
        last ? speedOf(fall! / (1 - lowered)) : 0,
      ],
    ),
  );
}

/**
 * Least share of the time (2%, dimensionless) for a straight piece and for what lies
 * between both, bounding the clearance speed `rise / lifted` and `across / (lowered - lifted)`
 * within 50x of the average speed.
 */
const LEAST_SHARE = 0.02;
