import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMoviePhysicsImpact } from "@automovie/physics";

import { WORLD } from "../frame-moving/WORLD";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { holdLocks } from "../joint-keeping/holdLocks";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { linkFrame } from "../staging-reporting/linkFrame";
import type { IImpactBody } from "./IImpactBody";
import type { IStrike } from "./IStrike";
import { impactBody } from "./impactBody";
import { impactGroup } from "./impactGroup";

/**
 * Write the impacts of one second as one request.
 *
 * A push goes on through every relation that holds through that second, up to what has no moving part. Such
 * a relation keeps the speed that both sides have against each other, and so does a closed loop of a
 * rig. One that ends there holds nothing any more.
 *
 * Each mass that is assumed and can count in the impact is a warning of the answer. The request
 * already holds the assumed number, so the solver cannot tell it.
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
  { reached, held }: ReturnType<typeof impactGroup> = impactGroup(
    timed,
    strikes,
  ),
): IAutoMovieStagingResult<IWritten> {
  const { staging } = timed;
  const { second } = strikes[0]!;
  const locks: ReturnType<typeof holdLocks> = holdLocks(timed, pieces).filter(
    ({ interval: { start, end } }) => start <= second && second < end,
  );
  const firmByBody: Map<number, Set<number>> = new Map();
  const markFirm = (body: number, coordinate: number): void => {
    let set: Set<number> | undefined = firmByBody.get(body);
    if (set === undefined) firmByBody.set(body, set = new Set());
    set.add(coordinate);
  };
  for (const strike of strikes)
    for (const use of strike.stiff)
      for (const coordinate of use.coordinates) markFirm(use.body, coordinate);
  for (const lock of locks) markFirm(lock.body, lock.coordinate);
  const bodies: IImpactBody[] = [];
  const numbers = new Map<number, number>();
  for (const one of pose.bodies) {
    if (!reached.has(one.body)) continue;
    const firm: ReadonlySet<number> | undefined = firmByBody.get(one.body);
    const isFirm = (coordinate: number): boolean => firm?.has(coordinate) ?? false;
    const written: IAutoMovieStagingResult<IImpactBody> = impactBody(
      timed,
      one,
      isFirm,
    );
    if (!written.success) return written;
    numbers.set(one.body, bodies.length);
    bodies.push(written.value);
  }

  const joins: AutoMoviePhysicsImpact.IJoin[] = held
    // An unvisited neighbor of a fixed support is not a second world anchor.
    .filter(({ a, b }) => (numbers.has(a.body) || numbers.has(b.body)) &&
      (a.body === -1 || numbers.has(a.body)) && (b.body === -1 || numbers.has(b.body)))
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
      const names = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.filter(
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
    if (holds.length > 0)
      joins.push(joinOf(statement, a, on, holds, 0, strike.witness?.point));
  }
  // The solver weighs only bodies that answer a touch with a response or a join.
  const asked: ReadonlySet<number> = new Set(
    [...touches.filter(({ response }) => response !== null), ...joins].flatMap(
      ({ a, b }) => [a, b].flatMap(({ body, answers }) => (answers ? [body] : [])),
    ),
  );
  const warnings: readonly IPasses.IFinding[] = bodies.flatMap(
    ({ assumed }, index) => (asked.has(index) ? assumed : []),
  );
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
    ...(warnings.length > 0 && { warnings }),
  };

  function numberOf(body: number): number {
    return numbers.get(body) ?? -1;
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
