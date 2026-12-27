import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAttitudeAlong,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IFacing } from "./IFacing";
import type { IFollower } from "./IFollower";
import type { IHeading } from "./IHeading";
import type { IWayPart } from "./IWayPart";
import { carryUpright } from "./carryUpright";
import { faceAlong } from "./faceAlong";
import { findSteep } from "./findSteep";
import { fitTurns } from "./fitTurns";
import { headOn } from "./headOn";
import { listStands } from "./listStands";
import { tellWay } from "./tellWay";
import { turnByStep } from "./turnByStep";

/**
 * Turn a frame with the direction of its way, with its upright axis nearest to the up
 * direction.
 *
 * Its four numbers are a spline of their own through the exact attitudes at the knots of
 * the way, with more of them where the tolerance asks for it. Where the way runs along its
 * up direction no axis is nearest to it, and the upright axis is carried without any turn
 * about the way. Where the way stands the frame turns from the direction in which it came
 * to the next one by the eased step.
 *
 * @param way A way whose direction jumps at a stand only.
 * @param start The attitude at the begin. A way that never moves keeps it, and one that is
 *   steep from begin to end takes its upright axis.
 * @param findings Gets an upright axis that was assumed, and an attitude that it misses.
 *
 * @reference [R. L. Bishop, There Is More Than One Way to Frame a Curve, Amer. Math. Monthly 82(3):246–251 (1975)](https://doi.org/10.1080/00029890.1975.11993807): rotation-minimizing parallel-transport framing along steep tangent segments.
 */
export function turnAlong(
  way: IAutoMovieStagedCurve,
  { axis, upright }: IAutoMovieStagingAttitudeAlong,
  start: IAutoMovieQuaternion,
  { backward, up }: Pick<IFollower, "backward" | "up">,
  tolerance: number,
  findings: StagedFinding[],
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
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
  const step = AutoMovieKinematicsEasedStep.shape({
    peak: 0.5,
    meets: { type: "share", share: 1 },
  });
  if (!step.success) return step;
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
  const append = (part: IWayPart): void => {
    for (let i = 1; i < part.times.length; ++i) times.push(part.times[i]!);
    for (const value of part.coefficients) coefficients.push(value);
  };
  const rest: readonly number[] = [0, 0, 0, 0];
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
    const face: (at: number) => IFacing = follow(
      first,
      last,
      steep,
      known ?? list(start),
    );
    const [from, to]: readonly [number, number] = [
      way.times[first]!,
      way.times[last + 1]!,
    ];
    const knots: readonly number[] = [...new Set([...way.times.subarray(first, last + 2), ...steep.flat()])].sort(
      (a, b) => a - b,
    );
    const begin: IFacing = face(from);
    if (waiting !== null) {
      append(
        turnByStep(
          known ?? begin.turn,
          begin.turn,
          waiting,
          from,
          step.value.bends,
          tolerance,
        ),
      );
      known = endOf();
      waiting = null;
    }
    const { part, missed } = fitTurns(
      (at) => face(at).turn,
      knots,
      [
        first > 0 ? rest : begin.rate,
        last + 1 < stands.length ? rest : face(to).rate,
      ],
      known,
      tolerance,
    );
    if (missed > 0)
      findings.push(tellWay({
        kind: "range",
        value: tolerance,
        expected: "A tolerance that at most 4096 attitudes keep",
        reason: `The attitude along this way needs more than 4096 of them for ${tolerance} degrees. With these it misses by up to ${missed} degrees.`,
        fix: "State a greater tolerance of the angle.",
      }, ["tolerance", "angle"]));
    append(part);
    known = endOf();
    first = last;
  }
  if (waiting !== null)
    append(turnByStep(known!, known!, waiting, exit, step.value.bends, tolerance));
  return {
    success: true,
    value: {
      kind: "attitude",
      width: 4,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
  };

  /** The attitude at the end of what is laid so far. */
  function endOf(): readonly number[] {
    const cubics: readonly number[] = coefficients.slice(-16);
    const length: number = times.at(-1)! - times.at(-2)!;
    return rest.map((_, c) =>
      cubics.slice(4 * c, 4 * c + 4).reduceRight(
        (sum, one) => sum * length + one,
        0,
      ),
    );
  }

  /** The attitude at any parameter of the pieces between two stands. */
  function follow(
    first: number, last: number, steep: readonly (readonly [from: number, to: number])[], before: readonly number[],
  ): (at: number) => IFacing {
    const head = (at: number): IHeading => {
      let piece: number = first;
      let high: number = last + 1;
      while (piece + 1 < high) {
        const middle: number = Math.floor((piece + high) / 2);
        if (way.times[middle]! > at) high = middle;
        else piece = middle;
      }
      const side: AutoMovieCompilerSide = at === way.times[last + 1]
        ? "left"
        : "right";
      return headOn(way, piece, at - way.times[piece]!, side, backward);
    };
    /** The frame whose forward axis goes ahead with a stated upright axis. */
    const stand = ({ ahead }: IHeading, upright: IAutoMovieVector3): IFacing => ({
      turn: list(
        Q.multiply(
          AutoMovieGeometryMath.quaternionFromBasis(
            V.cross(upright, ahead),
            upright,
            ahead,
          ),
          own,
        ),
      ),
      rate: null,
    });
    const nearestUp = (ahead: IAutoMovieVector3): IAutoMovieVector3 => {
      const [x, y, z, w]: readonly number[] = before;
      const former: IAutoMovieQuaternion = Q.normalize({
        x: x!,
        y: y!,
        z: z!,
        w: w!,
      });
      const nearer: IAutoMovieQuaternion = AutoMovieGeometryMath.rotationBetween(
        Q.rotateVector(former, forward),
        ahead,
      );
      const turned: IAutoMovieVector3 = Q.rotateVector(
        nearer,
        Q.rotateVector(former, upward),
      );
      return V.normalize(V.addScaled(turned, ahead, -V.dot(turned, ahead)));
    };
    const carried = steep.map(([from, to]) => {
      const [enters, leaves]: readonly [boolean, boolean] = [from > way.times[first]!, to < way.times[last + 1]!];
      const nearest = (at: number): IAutoMovieVector3 => faceAlong(head(at), at, { own, up })!.upright;
      const knots: readonly number[] = [from, ...way.times.subarray(first, last + 2).filter((
        at,
      ) => at > from && at < to), to];
      if (enters)
        return { from, to, upright: carryUpright(head, knots, nearest(from), leaves ? nearest(to) : null) };
      if (leaves)
        return { from, to, upright: carryUpright(head, [...knots].reverse(), nearest(to), null) };
      // Nothing beside the stretch tells an attitude, so it is the least turn from the one before.
      const { ahead } = head(from);
      return { from, to, upright: carryUpright(head, knots, nearestUp(ahead), null) };
    });
    return (at) => {
      const heading: IHeading = head(at);
      const stretch = carried.find(({ from, to }) => at >= from && at <= to);
      if (stretch) return stand(heading, stretch.upright(at));
      return faceAlong(heading, at, { own, up }) ??
        stand(heading, carried[0]?.upright(at) ?? nearestUp(heading.ahead));
    };
  }
}

/** Greatest angle between the way and its up direction at which it counts as steep, degrees. */
const STEEPEST = 45;

/** Sine of the angle between two axes up to which they lie along each other. */
const ALONG = 1e-6;
