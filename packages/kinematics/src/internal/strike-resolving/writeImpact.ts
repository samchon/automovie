import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations as Reading,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsImpact } from "@automovie/physics";

import { holdOf } from "../contact-resting/holdOf";
import { WORLD } from "../frame-moving/WORLD";
import { rigidFrame } from "../frame-moving/rigidFrame";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { holdLocks } from "../joint-keeping/holdLocks";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { linkFrame } from "../staging-reporting/linkFrame";
import type { IImpactBody } from "./IImpactBody";
import type { IStrike } from "./IStrike";
import { impactBody } from "./impactBody";

/**
 * Write the impacts of one second as one request.
 *
 * A push goes on through every relation that holds through that second, up to what stands fixed. Such
 * a relation keeps the speed that both sides have against each other, and so does a closed loop of a
 * rig. One that ends there holds nothing any more.
 *
 * @param pose The state of the bodies before the impact. One without an entry counts as the world.
 * @param strikes The impacts, all of one second.
 * @param normals A normal for each strike whose statement leaves it open, or `null`.
 */
export function writeImpact(
  timed: Pick<ITimed, "passes" | "staging" | "schedule" | "opened" | "touches">,
  pieces: readonly IAutoMovieResolvedPieces[],
  pose: IAutoMovieResolvedPose,
  strikes: readonly IStrike[],
  normals: readonly (IAutoMovieVector3 | null)[],
): IAutoMovieStagingResult<IWritten> {
  const { staging, schedule: { seconds } } = timed;
  const { second } = strikes[0]!;
  const held: readonly IHeld[] = staging.statements.flatMap((
    { statement: { type }, frames },
    statement,
  ) => {
    if (
      type !== "relation" || strikes.some((one) => one.statement === statement)
    )
      return [];
    const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    if (!(start <= second && second < end)) return [];
    // What a touch joins from now on was not joined before.
    if (
      start === second && timed.touches?.some(({ relation }) => relation === statement)
    )
      return [];
    const [a, b] = [rigidFrame(frames[0]!), rigidFrame(frames[1]!)];
    if (a === null || b === null) return [];
    const hold: ReturnType<typeof holdOf> = holdOf(staging, statement);
    const names = Reading.DIRECTION_NAMES.filter((name) => hold[name]?.type !== "open" && hold[name]?.type !== "bounded");
    return [{ statement, a, b, names }];
  });

  const reached: Set<number> = new Set(
    strikes.flatMap(({ a, b }) => [a.body, b.body]),
  );
  // The set is read on while it grows, so all that hangs together is reached.
  for (const body of reached)
    if (body !== -1 && !staging.bodies[body]!.fixed)
      for (
      const { a, b } of
      held
    )
      if (
      a.body === body ||
      b.body === body
    )
      reached.add(a.body).add(b.body);
  const locks: ReturnType<typeof holdLocks> = holdLocks(timed, pieces).filter(
    ({ interval: { start, end } }) => start <= second && second < end,
  );
  const stiff = strikes.flatMap((one) => one.stiff);
  const bodies: IImpactBody[] = [];
  for (const one of pose.bodies) {
    if (!reached.has(one.body)) continue;
    const isFirm = (coordinate: number): boolean =>
      stiff.some((use) => use.body === one.body && use.coordinates.includes(coordinate)) ||
      locks.some((lock) => lock.body === one.body && lock.coordinate === coordinate);
    const written: IAutoMovieStagingResult<IImpactBody> = impactBody(
      timed,
      one,
      isFirm,
    );
    if (!written.success) return written;
    bodies.push(written.value);
  }

  const joins: AutoMoviePhysicsImpact.IJoin[] = held
    .filter(({ a, b }) => numberOf(a.body) !== -1 || numberOf(b.body) !== -1)
    .map(({ statement, a, b, names }) => joinOf(statement, a, b, names, null));
  for (const { pose: { body } } of bodies)
    for (const loop of staging.bodies[body]!.rig.couplings) {
      if (loop.type !== "loop") continue;
      const [a, b] = [loop.a, loop.b].map(
        ({ link, transform }): IAutoMovieResolvedFrameFixed => ({
          type: "fixed",
          body,
          link,
          site: -1,
          transform,
        }),
      );
      const names = Reading.DIRECTION_NAMES.filter(
        (name) => loop.hold[name]?.type !== "open" && loop.hold[name]?.type !== "bounded",
      );
      joins.push(joinOf(-1, a!, b!, names, null));
    }
  const touches: AutoMoviePhysicsImpact.ITouch[] = [];
  const [touched, parts]: [number[], number[]] = [[], []];
  for (const [index, strike] of strikes.entries()) {
    const { statement, a, b, kind, response, answers, holds } = strike;
    const on: IAutoMovieResolvedFrameFixed = b.frame ??
      linkFrame(b.body, b.link);
    if (kind === "end") {
      touched.push(-1);
      parts.push(joins.push(joinOf(statement, a, on, ["y"], strike.parts)) - 1);
      continue;
    }
    parts.push(-1);
    touched.push(touches.push({
      statement, a: sideOf(a.body, a.link, answers[0]), b: sideOf(b.body, b.link, answers[1]),
      point: strike.witness?.point ?? placeOf(a).position,
      normal: strike.witness?.normal ?? normalOf(strike, normals[index] ?? null),
      response,
    }) - 1);
    if (holds.length > 0) joins.push(joinOf(statement, a, on, holds, 0, strike.witness?.point));
  }
  return {
    success: true,
    value: {
      request: {
        bodies: bodies.map(({ body }) => body),
        touches,
        joins,
        pushes: [],
      },
      bodies,
      touches: touched,
      parts,
    },
  };

  function numberOf(body: number): number {
    return bodies.findIndex((one) => one.pose.body === body);
  }

  function sideOf(body: number, link: number, answers: boolean): ISide {
    const number: number = numberOf(body);
    return number === -1
      ? { body: -1, link: 0, answers: false }
      : { body: number, link, answers };
  }

  function placeOf(
    { body, link, transform: { position, rotation } }: IAutoMovieResolvedFrameFixed,
  ): IAutoMovieRigidTransform {
    const own: IImpactBody.ILink | undefined = bodies[numberOf(
      body,
    )]?.links[link];
    if (own === undefined) return { position, rotation };
    return {
      position: AutoMovieGeometryVector3.add(
        own.origin,
        AutoMovieGeometryQuaternion.rotateVector(own.rotation, position),
      ),
      rotation: AutoMovieGeometryQuaternion.multiply(own.rotation, rotation),
    };
  }

  /** From the striking side to the struck one. Without a length the service takes it along both centres. */
  function normalOf(
    { a, b, isTurned }: IStrike,
    wanted: IAutoMovieVector3 | null,
  ): IAutoMovieVector3 {
    if (!isTurned && wanted !== null) return wanted;
    if (isTurned || a.site !== -1) return outward(placeOf(a).rotation, "y");
    if (b.frame !== null && b.frame.site !== -1)
      return AutoMovieGeometryVector3.scale(outward(placeOf(b.frame).rotation, "y"), -1);
    return { x: 0, y: 0, z: 0 };
  }

  /**
   * @param speed Metres per second in each direction afterwards, or `null` for the speeds of now.
   */
  function joinOf(
    statement: number,
    a: IAutoMovieResolvedFrameFixed,
    b: IAutoMovieResolvedFrameFixed,
    names: readonly (keyof IAutoMovieDirections)[],
    speed: number | null,
    point: IAutoMovieVector3 = placeOf(b).position,
  ): AutoMoviePhysicsImpact.IJoin {
    const { rotation } = placeOf(a);
    const [first, second] = [speedOf(a, point), speedOf(b, point)];
    const rows: number[] = [];
    const speeds: number[] = [];
    for (const name of names) {
      const isTurn: boolean = name.startsWith("turn");
      const { x, y, z }: IAutoMovieVector3 = outward(
        rotation,
        isTurn
          ? (name.slice(4).toLowerCase() as "x" | "y" | "z")
          : (name as "x" | "y" | "z"),
      );
      rows.push(...(isTurn ? [x, y, z, 0, 0, 0] : [0, 0, 0, x, y, z]));
      const kind = isTurn ? "angular" : "linear";
      const now: number = AutoMovieGeometryVector3.dot(
        AutoMovieGeometryVector3.subtract(second[kind], first[kind]),
        { x, y, z },
      );
      speeds.push(
        speed ?? now * (isTurn ? AutoMovieGeometryMath.radians(1) : 1),
      );
    }
    return {
      statement,
      a: sideOf(a.body, a.link, true),
      b: sideOf(b.body, b.link, true),
      point,
      rows: Float64Array.from(rows),
      speeds: Float64Array.from(speeds),
    };
  }

  /** How a link moves at a point, metres and degrees per second. */
  function speedOf(
    { body, link }: IAutoMovieResolvedFrameFixed,
    point: IAutoMovieVector3,
  ): typeof WORLD.velocity {
    const own: IImpactBody.ILink | undefined = bodies[numberOf(
      body,
    )]?.links[link];
    if (own === undefined) return WORLD.velocity;
    const { origin, linear, angular } = own;
    return {
      linear: speedOfPoint(
        { linear, angular },
        AutoMovieGeometryVector3.subtract(point, origin),
      ),
      angular,
    };
  }
}

type ISide = AutoMoviePhysicsImpact.ISide;

/** A relation that goes on through the impact. */
interface IHeld {
  readonly statement: number;
  readonly a: IAutoMovieResolvedFrameFixed;
  readonly b: IAutoMovieResolvedFrameFixed;
  readonly names: readonly (keyof IAutoMovieDirections)[];
}

/** Everything that an impact reaches, as its service takes it. */
interface IWritten {
  readonly request: AutoMoviePhysicsImpact.IProps;

  /** The bodies in the order of the request. */
  readonly bodies: readonly IImpactBody[];

  /** Number of the touch of each strike, or -1 for one that parts. */
  readonly touches: readonly number[];

  /** Number of the join by which each strike parts, or -1. */
  readonly parts: readonly number[];
}

/** One axis of a frame in the world. */
function outward(
  rotation: IAutoMovieQuaternion,
  axis: "x" | "y" | "z",
): IAutoMovieVector3 {
  return AutoMovieGeometryQuaternion.rotateVector(rotation, {
    x: Number(axis === "x"),
    y: Number(axis === "y"),
    z: Number(axis === "z"),
  });
}
