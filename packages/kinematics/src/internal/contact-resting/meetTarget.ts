import {
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";
import { placeFinding } from "../finding-placing/placeFinding";
import type { IMoving } from "../frame-moving/IMoving";
import { carryMotion } from "../frame-moving/carryMotion";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { frameMotion } from "../frame-moving/frameMotion";
import { invertMotion } from "../frame-moving/invertMotion";
import { motionFromDirections } from "../frame-moving/motionFromDirections";
import { relativeTo } from "../frame-moving/relativeTo";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import { standsOver } from "../frame-owners/standsOver";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { walkBounds } from "../motion-measuring/walkBounds";
import type { IAskedDuration } from "../schedule-setting/IAskedDuration";
import type { IFreeContact } from "../schedule-setting/IFreeContact";
import { earliestContact } from "../schedule-setting/earliestContact";
import { wantedReach } from "../schedule-setting/wantedReach";
import { askRange } from "../statement-measuring/askRange";
import { limitGoer } from "../way-playing/limitGoer";
import { encloseTargetGap } from "./encloseTargetGap";

/**
 * Find when a contact with something that moves comes about, and ask for that time.
 *
 * It stands before the first pose of the step that goes there, when its target is finished. The
 * answer is a least duration from the leaving to the contact. The times are set again with it, and
 * then the contact has a second like any other.
 *
 * Who goes reaches the target as soon as the limits of its joints and its wanted time allow. A
 * target that is out of reach all the time is met where the least is missing, and that is told.
 * Two that work in one step go to each other from where they are when they leave.
 *
 * A direction that the contact leaves open keeps the number that it has at the leaving.
 *
 * @param movement The movement of the bodies before the step, with what is stated of the step.
 * @param step The step of the body that goes there.
 * @param asked The bounds that earlier rounds have found. The contact comes no earlier than they allow.
 * @returns The bound, or `null` when the statement brings no two frames together.
 */
export function meetTarget(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  step: number,
  { statement, open }: IFreeContact,
  asked: readonly IAskedDuration[],
): IAutoMovieStagingResult<IAskedDuration | null, IAskedDuration | null> {
  const { staging, reads, schedule, steps } = timed;
  const { seconds } = schedule;
  const { tolerance } = staging.staging;
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> | null = holdOfContact(
    resolved,
  );
  const [a, b]: readonly (IAutoMovieResolvedFrame | undefined)[] = resolved.frames;
  if (hold === null || a === undefined || b === undefined)
    return { success: true, value: null };

  const leaves: number = seconds[open.from]!;
  const interval: IAutoMovieMotionInterval = {
    start: Math.max(leaves, earliestContact(timed, { open }, asked)),
    end: Math.max(leaves, seconds[open.to]!),
  };
  const left: ReturnType<typeof frameMotion> = frameMotion(
    timed,
    pieces,
    [a, b],
    leaves,
    leaves === 0 ? "right" : "left",
  );
  if (!left.success) return { ...left, value: null };
  const [first, second] = left.value as readonly [IMoving, IMoving];
  // Where the second frame shall be in the first one, with what is open as it is now.
  const six: Float64Array = directionsBetween(first.at, second.at);
  const walk = new StatementWalk(resolved);
  walk.window();
  const keyed: { index: number; bound: IMeasureBound }[] = [];
  let movingKeyed: boolean = false;
  for (const [index, name] of AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.entries()) {
    const direction = hold[name];
    if (direction === undefined) six[index] = 0;
    else if (direction.type === "held") {
      if (typeof direction.value === "number") six[index] = direction.value;
      else {
        const bound = walkBounds(walk, seconds, {
          least: direction.value,
        }).least!;
        keyed.push({ index, bound });
        const constant: number | null = constantOf(bound);
        if (constant !== null) six[index] = constant;
        else {
          movingKeyed = true;
          six[index] = bound.from(leaves)[0]!;
        }
      }
    } else if (direction.type === "bounded")
      walkBounds(walk, seconds, direction);
    else if (
      direction.type === "kept" ||
      (direction.type === "rested" &&
      direction.at !== undefined)
    )
      walk.moment();
  }
  const within: IAutoMovieRigidTransform = frameFromDirections(six);
  const back: IAutoMovieRigidTransform = relativeTo(
    within,
    frameFromDirections(new Float64Array(6)),
  );
  const { may } = reads.statements[statement]!;
  const inStep: ReadonlySet<number> = new Set(
    steps[step]!.stretches.map(({ body }) => body),
  );
  const goerOf = (frame: IAutoMovieResolvedFrame): number =>
    ownersOfFrame(frame).find((body) => inStep.has(body) && may.some((one) => one.body === body)) ??
      -1;
  // Who goes brings its own origin to the point that the other side carries for it.
  const sides: readonly [ISide, ISide] = [
    { frame: a, point: within.position, goer: goerOf(a) },
    { frame: b, point: back.position, goer: goerOf(b) },
  ];
  const [one, other]: readonly [ISide, ISide] = sides[1].goer !== -1
    ? [sides[1], sides[0]]
    : [sides[0], sides[1]];
  if (one.goer === -1) return { success: true, value: null };
  const isMutual: boolean = other.goer !== -1 && other.goer !== one.goer;
  // A fixed bearer can still carry a moving target. Sample the stated
  // offset in its own axes, reversing the whole motion if the first end goes.
  const targetPoint = (bearer: IMoving, at: number): IPoint => {
    if (!movingKeyed) return pointOf(bearer, other.point);
    const values = six.slice();
    const rates = new Float64Array(6);
    for (const { index, bound } of keyed) {
      const read = askRange(
        { least: bound, most: null },
        at,
        at === 0 ? "right" : "left",
      );
      values[index] = read.least;
      rates[index] = read.leastRate;
    }
    const offset = motionFromDirections(values, rates);
    const point = carryMotion(
      bearer,
      other === sides[0] ? offset : invertMotion(offset),
    );
    return { at: point.at.position, velocity: point.velocity.linear };
  };

  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const own: IPoint = pointOf(one === sides[0] ? first : second, origin);
  const met: IPoint = pointOf(one === sides[0] ? second : first, other.point);
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    met.at,
    own.at,
  );

  const wants: AutoMovieKinematicsMeetingTime.IWanted | null = wantedReach(
    timed,
    { open },
  );
  const limits: ReturnType<typeof limitGoer>[] = [one, ...(isMutual ? [other] : [])].map(
    ({ goer, frame }) => limitGoer(timed, goer, frame, may),
  );
  const bounds: Extract<ReturnType<typeof limitGoer>, { readonly success: true }>["value"][] = [];
  for (const limit of limits) {
    if (!limit.success) return { ...limit, value: null };
    bounds.push(limit.value);
  }
  const speedOf = (
    velocity: IAutoMovieVector3,
    along: IAutoMovieVector3,
    most: number | null,
  ): number => {
    const length: number = AutoMovieGeometryVector3.length(along);
    return length === 0
      ? 0
      : Math.min(
          most ?? Infinity,
          Math.max(0, AutoMovieGeometryVector3.dot(velocity, along) / length),
        );
  };
  // A target that stands is read once behind the begin, where it may still have come to a stop.
  const isStanding: boolean = !isMutual && other.frame.type === "fixed" &&
    standsOver(staging, pieces, other.frame.body === -1 ? [] : [other.frame.body], interval);
  const standingTarget: boolean = keyed.length === 0 && (isStanding || isMutual);
  // A keyed offset that never moves is the same point, so the enclosure still bounds it; the
  // miss itself is not certified, since the keyed declaration is not part of the enclosure.
  const enclosed = !standingTarget && !isMutual && !movingKeyed &&
    other.frame.type === "fixed" && other.frame.body >= 0 && other.frame.link === 0
    ? encloseTargetGap(
        pieces,
        other.frame.body,
        other.frame.transform,
        other.point,
        own.at,
        interval,
      )
    : null;
  let standing: IAutoMovieStagingResult<readonly IMoving[]> | undefined;
  const found: ReturnType<typeof AutoMovieKinematicsMeetingTime.find> = AutoMovieKinematicsMeetingTime.find({
    interval,
    standing: standingTarget,
    certify: true,
    ...(keyed.length > 0 ? { keyed: true } : {}),
    ...(enclosed === null
      ? { cuts: seconds }
      : { enclose: enclosed.enclose, cuts: [...seconds, ...enclosed.cuts] }),
    step: AutoMovieGeometryMotionSampling.FRAME_STEP,
    tolerance: tolerance.time,
    target: (at) => {
      // Two that go to each other cover the way between them as it is when they leave.
      if (isMutual) {
        if (!movingKeyed)
          return { success: true, value: { at: way, recedes: 0 } };
        const point = targetPoint(other === sides[0] ? first : second, at);
        return { success: true, value: { at: AutoMovieGeometryVector3.subtract(point.at, own.at), recedes: 0 } };
      }
      const read = (): IAutoMovieStagingResult<readonly IMoving[]> => frameMotion(
        timed,
        pieces,
        [other.frame],
        at,
        at === 0 ? "right" : "left",
      );
      const there: IAutoMovieStagingResult<readonly IMoving[]> = isStanding && at > interval.start
        ? (standing ??= read())
        : read();
      if (!there.success) return there;
      const point: IPoint = targetPoint(there.value[0]!, at);
      const ahead: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        point.at,
        own.at,
      );
      return {
        success: true,
        value: { at: point.at, recedes: speedOf(point.velocity, ahead, null) },
      };
    },
    goers: bounds.map(({ speed, acceleration }, goer) => ({
      leaves,
      at: goer === 0 ? own.at : met.at,
      start: goer === 0 ? speedOf(own.velocity, way, speed) : speedOf(met.velocity, AutoMovieGeometryVector3.scale(way, -1), speed),
      speed,
      acceleration,
      braking: acceleration,
      detour: 1,
      // The wanted time belongs to the whole way, of which each of two covers a part.
      wants: isMutual ? null : wants,
    })),
  });
  if (found.value === null) return { ...found, value: null };

  const { limit } = bounds.reduce(
    (slow, next) => ((next.speed ?? Infinity) < (slow.speed ?? Infinity)
      ? next
      : slow),
  );
  const value: IAskedDuration = {
    statement,
    bound: {
      from: open.from,
      to: open.moment,
      least: found.value.second - leaves,
      most: Infinity,
      prefers: null,
      statement: limit === null ? resolved.address : null,
      limit,
    },
  };
  const errors: readonly IPasses.IFinding[] = found.success
    ? []
    : found.errors.map((error) =>
        placeFinding(staging, statement, { ...error, segments: [] }),
      );
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** One side of a contact. */
interface ISide {
  readonly frame: IAutoMovieResolvedFrame;

  /** The point of its frame that has to come to the other side. */
  readonly point: IAutoMovieVector3;

  /** Number of the body that goes there in the step, or -1 when it is finished before. */
  readonly goer: number;
}

/** A point that moves in the world. */
interface IPoint {
  readonly at: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
}

/** Where the second frame of a contact shall be in the first one, or `null` when it joins no two frames. */
function holdOfContact(
  { statement }: IAutoMovieResolvedStatement,
): AutoMovieResolvedNumbers<IAutoMovieDirections> | null {
  if (statement.type === "goal")
    return statement.aim.type === "frame" ? (statement.aim.hold ?? {}) : null;
  if (statement.type !== "relation" || statement.meet !== "frames") return null;
  return statement.hold ?? {};
}

/** A point that is rigid in a moving frame. */
function pointOf({ at, velocity }: IMoving, point: IAutoMovieVector3): IPoint {
  const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    at.rotation,
    point,
  );
  return {
    at: AutoMovieGeometryVector3.add(at.position, arm),
    velocity: speedOfPoint(velocity, arm),
  };
}

/** The one value of a keyed bound whose cubics never change, or `null` when it moves. */
function constantOf(bound: IMeasureBound): number | null {
  let value: number | null = null;
  for (const start of bound.cuts.length === 0 ? [0] : bound.cuts) {
    const cubic: Float64Array = bound.from(start);
    if (cubic[1] !== 0 || cubic[2] !== 0 || cubic[3] !== 0) return null;
    if (value === null) value = cubic[0]!;
    else if (cubic[0] !== value) return null;
  }
  return value;
}
