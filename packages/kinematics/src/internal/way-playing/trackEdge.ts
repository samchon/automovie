import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fitMotion } from "../curve-writing/fitMotion";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { carryMotion } from "../frame-moving/carryMotion";
import { frameMotion } from "../frame-moving/frameMotion";
import { invertMotion } from "../frame-moving/invertMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import { lateBends } from "../frame-owners/lateBends";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Follow the straight edge between two frames as one stiff thing.
 *
 * Its frame goes with the first end and is turned beside that one only as far as the edge itself
 * turns there. So an edge that one link carries moves exactly as the link does. Turning about its
 * own line is of no meaning for a line and is left out.
 *
 * Two ends that come nearer or go apart have no edge of one length. It keeps the length that it has
 * at the begin, which is told. An edge no longer than the tolerance is `null`.
 *
 * @param ends The frames of both ends, whose bodies exist over the whole interval.
 * @param tell Takes a finding without a place.
 */
export function trackEdge(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  ends: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame],
  interval: IAutoMovieMotionInterval,
  tell: IPasses["tell"],
): IAutoMovieStagingResult<ITrackedEdge | null> {
  const { staging } = timed;
  /** The second end as the first one sees it, and the first one in the world. */
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<readonly [IMoving, IMoving]> => {
    const both: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      ends,
      second,
      side,
    );
    if (!both.success) return both;
    const [a, b] = both.value as readonly [IMoving, IMoving];
    return { success: true, value: [a, carryMotion(invertMotion(a), b)] };
  };
  const first: ReturnType<typeof read> = read(interval.start, "right");
  if (!first.success) return first;
  const to: IAutoMovieVector3 = first.value[1].at.position;
  const length: number = AutoMovieGeometryVector3.length(to);
  if (length <= staging.staging.tolerance.distance)
    return { success: true, value: null };
  const begin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    to,
    1 / length,
  );

  let apart: number = 0;
  const bodies: readonly number[] = ends.some(({ type }) => type === "derived")
    ? [...staging.bodies.keys()]
    : ends.flatMap(bodiesOfFrame);
  const move: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval,
    bends: lateBends(bendsOf(staging, pieces, bodies), ends),
    read: (second, side) => {
      const now: ReturnType<typeof read> = read(second, side);
      if (!now.success) return now;
      const [a, { at: { position }, velocity: { linear } }] = now.value;
      const far: number = AutoMovieGeometryVector3.length(position);
      apart = Math.max(apart, Math.abs(far - length));
      return {
        success: true,
        value: relativeMotion(
          WORLD,
          carryMotion(a, turnToward(begin, position, far, linear)),
        ),
      };
    },
    tolerance: staging.staging.tolerance,
    name: "The edge that cuts",
    tell,
  });
  if (!move.success) return move;
  if (apart > staging.staging.tolerance.distance)
    tell(
      stagingFinding({
        kind: "missed",
        segments: ["along"],
        value: apart,
        expected: "Two ends that keep their distance while the edge cuts",
        reason: `The ends of the edge come up to ${apart} m nearer to each other or farther apart than they are at the begin. The edge keeps its length of ${length} m from its first end on.`,
        fix: "Name two frames of one link, or state a cut for each edge.",
      }),
    );
  return { success: true, value: { move: move.value, to } };
}

/** A straight edge of one length that moves. */
interface ITrackedEdge {
  /** Movement of the frame of its first end in the world. */
  readonly move: IRootCurves;

  /** Its other end in that frame, metres. The first one is the origin. */
  readonly to: IAutoMovieVector3;
}

/** The shortest turn from one direction to that of a moving place, with its speed. */
function turnToward(
  begin: IAutoMovieVector3,
  place: IAutoMovieVector3,
  far: number,
  speed: IAutoMovieVector3,
): IMoving {
  const still: IMoving = {
    at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
  };
  // Both ends are at one place, so there is no direction to turn to.
  if (far === 0) return still;
  const now: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(place, 1 / far);
  const along: number = AutoMovieGeometryVector3.dot(now, speed);
  const change: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.addScaled(speed, now, -along),
    1 / far,
  );
  const raw: IAutoMovieQuaternion = {
    ...AutoMovieGeometryVector3.cross(begin, now),
    w: 1 + AutoMovieGeometryVector3.dot(begin, now),
  };
  const size: number = AutoMovieGeometryQuaternion.dot(raw, raw);
  // Turned by a half, every axis across the edge serves as well as any other.
  if (size === 0) {
    const { x, y, z } = begin;
    const side: IAutoMovieVector3 = Math.abs(x) < Math.abs(y)
      ? { x: 0, y: z, z: -y }
      : { x: -z, y: 0, z: x };
    return {
      ...still,
      at: {
        ...still.at,
        rotation: AutoMovieGeometryQuaternion.normalize({ ...side, w: 0 }),
      },
    };
  }
  const rate: IAutoMovieQuaternion = {
    ...AutoMovieGeometryVector3.cross(begin, change),
    w: AutoMovieGeometryVector3.dot(begin, change),
  };
  // Twice the vector part of the change times the inverse. A change of the length alone gives none.
  const { x, y, z }: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    rate,
    { x: -raw.x, y: -raw.y, z: -raw.z, w: raw.w },
  );
  const twice: number = AutoMovieGeometryMath.degrees(2 / size);
  return {
    at: { ...still.at, rotation: AutoMovieGeometryQuaternion.normalize(raw) },
    velocity: {
      linear: still.velocity.linear,
      angular: { x: twice * x, y: twice * y, z: twice * z },
    },
  };
}
