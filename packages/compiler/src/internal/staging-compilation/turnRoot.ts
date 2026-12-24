import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMassGroup } from "./IMassGroup";
import type { ITimed } from "./ITimed";
import { bendsOf } from "./bendsOf";
import { findingsOf } from "./findingsOf";
import { placeStarts } from "./placeStarts";
import { readFrameCurves } from "./readFrameCurves";
import { readPose } from "./readPose";
import { secondsWithin } from "./secondsWithin";
import { shapeOver } from "./shapeOver";
import { standCurve } from "./standCurve";
import { struckTurnings } from "./struckTurnings";
import { turnsOfFlight } from "./turnsOfFlight";

/**
 * Tell how the root of a body turns while its mass is moved.
 *
 * Over contacts it turns as in the movement so far, because the contacts can turn it. In the
 * air nothing can: the momentum with which it leaves stays, whatever its parts do. So it
 * leaves in the way that brings it to where it is turned when the next contact begins, with as
 * many whole turns as a goal in the air states, or else as the movement so far makes on the way there. When it is let go, its
 * momentum is given, and it goes on from the attitude at which it arrives. A flight that misses
 * something is taken as it is, with what it misses told. An impact ends a flight, and what it gives
 * begins the next one. Without any flight it turns as in the movement so far.
 *
 * A flight that is finished only in part now is led to its landing all the same, because nothing can
 * turn it later. What begins behind the last finished second is left to the step that finishes it.
 *
 * @param isHeld Whether another group holds this one at a second.
 */
export function turnRoot(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases, until }: IMassGroup,
  isHeld: (second: number) => boolean,
): IAutoMovieStagingResult<ITurned> {
  const { passes, staging, schedule } = timed;
  const { gravity, tolerance } = staging.staging;
  const { id, from, to } = staging.bodies[body]!;
  const readOwn = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<ITurn> => {
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: [body],
      second,
      side,
    });
    if (!pose.success) return pose;
    const { root, velocity } = pose.value.bodies[0]!;
    return {
      success: true,
      value: { rotation: root.rotation, angular: velocity!.angular },
    };
  };
  const isFree = (
    { contacts, burdens, interval: { start, end } }: IMassGroup.IPhase,
  ): boolean =>
    contacts.length === 0 && burdens.length === 0 && !isHeld((start + end) / 2);

  const struck: ReturnType<typeof struckTurnings> = struckTurnings(
    timed,
    pieces,
    body,
  );
  const parts: IPart[] = [];
  let by: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
  let flying: IAutoMovieVector3 | null = null;
  for (let index: number = 0; index < phases.length; ++index) {
    const first: IMassGroup.IPhase = phases[index]!;
    if (first.interval.start >= until) break;
    if (!isFree(first)) {
      parts.push({ interval: first.interval, by });
      flying = null;
      continue;
    }
    // One flight lasts as long as the same bodies are in the air and nothing strikes them.
    while (
      index + 1 < phases.length && isFree(phases[index + 1]!) && isSameList(phases[index + 1]!.bodies, first.bodies) &&
      !struck.has(phases[index + 1]!.interval.start)
    ) ++index;
    const interval: IAutoMovieMotionInterval = {
      start: first.interval.start,
      end: phases[index]!.interval.end,
    };
    const isBegun: boolean = interval.start === schedule.seconds[from]!;
    const leaves: IAutoMovieStagingResult<ITurn> = readOwn(
      interval.start,
      isBegun ? "right" : "left",
    );
    if (!leaves.success) return leaves;
    const lands: IAutoMovieStagingResult<ITurn> = readOwn(interval.end, "left");
    if (!lands.success) return lands;
    const next: IMassGroup.IPhase | undefined = phases[index + 1];
    let turning: IAutoMovieVector3 | null = flying;
    if (turning === null && first === phases[0]) {
      const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts(
        { passes, staging },
      );
      if (!starts.success) return starts;
      turning = isBegun
        ? (starts.value.bodies.find((one) => one.body === body)?.velocity?.angular ?? { x: 0, y: 0, z: 0 })
        : leaves.value.angular;
    }
    const hit = struck.get(interval.start);
    if (hit !== undefined) {
      const before: IAutoMovieVector3 = turning ??
        AutoMovieGeometryQuaternion.rotateVector(by, leaves.value.angular);
      turning =
        hit.angular ?? AutoMovieGeometryVector3.add(before, AutoMovieGeometryQuaternion.rotateVector(by, hit.change));
    }
    // Without an attitude to arrive in it keeps the turning with which it leaves.
    if (
      turning === null &&
      next === undefined &&
      interval.end === schedule.seconds[to]!
    )
      turning =
        AutoMovieGeometryQuaternion.rotateVector(by, leaves.value.angular);

    const shape: ReturnType<typeof shapeOver> = shapeOver({
      timed,
      pieces,
      body,
      bodies: first.bodies,
      seconds: secondsWithin(interval, bendsOf(staging, pieces, first.bodies)),
    });
    if (!shape.success) return shape;
    const wanted: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      by,
      lands.value.rotation,
    );
    const asked: ReturnType<typeof turnsOfFlight> = turnsOfFlight(
      timed,
      { pieces },
      body,
      interval,
    );
    findingsOf(asked).forEach((finding) =>
      passes.tell({
        ...finding,
        segments: ["bodies", body, ...finding.segments],
      }),
    );
    const { value: turns } = asked;
    const flown: ReturnType<typeof passes.fly> = passes.fly(
      `${staging.staging.id}/${id}/${first.phase}`,
      {
        // Only the attitude is asked here. The place of the mass is known, and no speed turns a body.
        body: { body, mass: null, shape: shape.value, solids: [] },
        gravity,
        tolerance,
        interval,
        start: {
          place: { x: 0, y: 0, z: 0 },
          attitude: AutoMovieGeometryQuaternion.multiply(by, leaves.value.rotation),
          velocity: { x: 0, y: 0, z: 0 },
          turning,
        },
        wishes:
          turning === null
            ? [
                {
                  type: "attitude",
                  statement: next?.contacts[0]?.at.relation ?? -1,
                  second: interval.end,
                  at: standCurve("attitude", [wanted.x, wanted.y, wanted.z, wanted.w], { start: interval.end, end: interval.end }),
                  turns: turns && { ...turns, axis: AutoMovieGeometryQuaternion.rotateVector(by, turns.axis) },
                },
              ]
            : [],
        outside: null,
        solids: [],
      },
    );
    findingsOf(flown).forEach((finding) =>
      passes.tell({
        ...finding,
        segments: ["bodies", body, ...finding.segments],
      }),
    );
    const attitude: IAutoMovieStagedCurve | null = flown.value?.pieces.attitude ??
      null;
    if (attitude === null) {
      parts.push({ interval, by });
      flying = null;
      continue;
    }
    parts.push({ interval, by: attitude });
    const arrived: ITurn = readTurn(attitude, interval.end, "left");
    flying = arrived.angular;
    // One that misses its landing arrives elsewhere too, and what follows must not jump.
    if (turning !== null || !flown.success)
      by =
        AutoMovieGeometryQuaternion.multiply(arrived.rotation, AutoMovieGeometryQuaternion.inverse(lands.value.rotation));
  }

  return {
    success: true,
    value: {
      bends: parts.flatMap((part) => ("kind" in part.by
        ? [...part.by.times]
        : [])),
      read: (second, side) => {
        const holding: readonly IPart[] = parts.filter(
          ({ interval: { start, end } }) => start <= second && second <= end,
        );
        const part: IPart = side === "left" ? holding[0]! : holding.at(-1)!;
        if ("kind" in part.by)
          return { success: true, value: readTurn(part.by, second, side) };
        const own: IAutoMovieStagingResult<ITurn> = readOwn(second, side);
        if (!own.success) return own;
        return {
          success: true,
          value: {
            rotation: AutoMovieGeometryQuaternion.multiply(
              part.by,
              own.value.rotation,
            ),
            angular: AutoMovieGeometryQuaternion.rotateVector(
              part.by,
              own.value.angular,
            ),
          },
        };
      },
    },
  };
}

/** How a root is turned at one second. */
interface ITurn {
  readonly rotation: IAutoMovieQuaternion;

  /** Degrees per second in the world. */
  readonly angular: IAutoMovieVector3;
}

/** A time in which the root turns by one rule. */
interface IPart {
  readonly interval: IAutoMovieMotionInterval;

  /** The turn that lies on the movement so far, or a flight that replaces it. */
  readonly by: IAutoMovieQuaternion | IAutoMovieStagedCurve;
}

/** The turning of a root over the time of its group. */
interface ITurned {
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<ITurn>;

  /** Seconds at which a flight bends. */
  readonly bends: readonly number[];
}

function readTurn(
  attitude: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): ITurn {
  const { at, velocity } = readFrameCurves(
    standCurve("place", [0, 0, 0], { start: second, end: second }),
    attitude,
    second,
    side,
  );
  return { rotation: at.rotation, angular: velocity.angular };
}

function isSameList(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((one, index) => one === b[index]);
}
