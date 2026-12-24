import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMeetingTime } from "@automovie/kinematics";

import type { IAskedDuration } from "./IAskedDuration";
import type { IFreeContact } from "./IFreeContact";
import type { IMovement } from "./IMovement";
import type { IMoving } from "./IMoving";
import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { DIRECTIONS } from "./DIRECTIONS";
import { bendsOf } from "./bendsOf";
import { bodiesOfFrame } from "./bodiesOfFrame";
import { directionsBetween } from "./directionsBetween";
import { fineTolerance } from "./fineTolerance";
import { fitCurve } from "./fitCurve";
import { frameFromDirections } from "./frameFromDirections";
import { frameMotion } from "./frameMotion";
import { limitGoer } from "./limitGoer";
import { ownersOfFrame } from "./ownersOfFrame";
import { placeFinding } from "./placeFinding";
import { relativeTo } from "./relativeTo";
import { secondsWithin } from "./secondsWithin";
import { standCurve } from "./standCurve";

/** How often the meeting is looked for again with the speed that its target has there. */
const ROUNDS: number = 3;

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
  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> | null = holdOfContact(resolved);
  const [a, b]: readonly (IAutoMovieResolvedFrame | undefined)[] = resolved.frames;
  if (hold === null || a === undefined || b === undefined) return { success: true, value: null };

  const leaves: number = seconds[open.from]!;
  const interval: IAutoMovieMotionInterval = { start: Math.max(leaves, earliest()), end: Math.max(leaves, seconds[open.to]!) };
  const left: ReturnType<typeof frameMotion> = frameMotion(timed, pieces, [a, b], leaves, leaves === 0 ? "right" : "left");
  if (!left.success) return { ...left, value: null };
  const [first, second] = left.value as readonly [IMoving, IMoving];
  // Where the second frame shall be in the first one, with what is open as it is now.
  const six: Float64Array = directionsBetween(first.at, second.at);
  for (const [index, name] of DIRECTIONS.entries()) {
    const direction = hold[name];
    if (direction === undefined) six[index] = 0;
    else if (direction.type === "held" && typeof direction.value === "number") six[index] = direction.value;
  }
  const within: IAutoMovieRigidTransform = frameFromDirections(six);
  const back: IAutoMovieRigidTransform = relativeTo(within, frameFromDirections(new Float64Array(6)));
  const { may } = reads.statements[statement]!;
  const inStep: ReadonlySet<number> = new Set(steps[step]!.stretches.map(({ body }) => body));
  const goerOf = (frame: IAutoMovieResolvedFrame): number =>
    ownersOfFrame(frame).find((body) => inStep.has(body) && may.some((one) => one.body === body)) ?? -1;
  // Who goes brings its own origin to the point that the other side carries for it.
  const sides: readonly [ISide, ISide] = [
    { frame: a, point: within.position, goer: goerOf(a) },
    { frame: b, point: back.position, goer: goerOf(b) },
  ];
  const [one, other]: readonly [ISide, ISide] = sides[1].goer !== -1 ? [sides[1], sides[0]] : [sides[0], sides[1]];
  if (one.goer === -1) return { success: true, value: null };
  const isMutual: boolean = other.goer !== -1 && other.goer !== one.goer;

  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const own: IPoint = pointOf(one === sides[0] ? first : second, origin);
  const met: IPoint = pointOf(one === sides[0] ? second : first, other.point);
  const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(met.at, own.at);
  const target: IAutoMovieStagingResult<IAutoMovieStagedCurve> = isMutual
    ? { success: true, value: standCurve("place", [way.x, way.y, way.z], { start: leaves, end: interval.end }) }
    : trackPoint(other);
  if (!target.success) return { ...target, value: null };

  const wants: AutoMovieKinematicsMeetingTime.IWanted | null = wantedTime();
  const limits: ReturnType<typeof limitGoer>[] = [one, ...(isMutual ? [other] : [])].map(({ goer, frame }) => limitGoer(timed, goer, frame, may));
  const bounds: Extract<ReturnType<typeof limitGoer>, { readonly success: true }>["value"][] = [];
  for (const limit of limits) {
    if (!limit.success) return { ...limit, value: null };
    bounds.push(limit.value);
  }
  const speedOf = (velocity: IAutoMovieVector3, along: IAutoMovieVector3, most: number | null): number => {
    const length: number = AutoMovieGeometryVector3.length(along);
    return length === 0 ? 0 : Math.min(most ?? Infinity, Math.max(0, AutoMovieGeometryVector3.dot(velocity, along) / length));
  };
  const find = (start: number, end: number): ReturnType<typeof AutoMovieKinematicsMeetingTime.find> =>
    AutoMovieKinematicsMeetingTime.find({
      target: target.value,
      interval: { start, end: Math.max(start, interval.end) },
      tolerance: tolerance.time,
      goers: bounds.map(({ speed, acceleration }, goer) => ({
        leaves,
        at: goer === 0 ? own.at : met.at,
        start: goer === 0 ? speedOf(own.velocity, way, speed) : speedOf(met.velocity, AutoMovieGeometryVector3.scale(way, -1), speed),
        end: Math.min(end, speed ?? Infinity),
        speed,
        acceleration,
        braking: acceleration,
        detour: 1,
        // The wanted time belongs to the whole way, of which each of two covers a part.
        wants: isMutual ? null : wants,
      })),
    });

  let end: number = 0;
  let found: ReturnType<typeof find> = find(interval.start, end);
  for (let round: number = 0; !isMutual && round < ROUNDS; ++round) {
    const there: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [other.frame], found.value.second, found.value.second === 0 ? "right" : "left");
    if (!there.success) return { ...there, value: null };
    const faced: number = speedOf(pointOf(there.value[0]!, other.point).velocity, AutoMovieGeometryVector3.subtract(found.value.at, own.at), null);
    // Its speed may change by as much as the tolerance of place allows in that of time.
    if (Math.abs(faced - end) * tolerance.time <= tolerance.distance / 4) break;
    end = faced;
    found = find(found.value.second, end);
  }

  const { limit } = bounds.reduce((slow, next) => ((next.speed ?? Infinity) < (slow.speed ?? Infinity) ? next : slow));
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
  const errors: readonly IPasses.IFinding[] = found.success ? [] : found.errors.map((error) => placeFinding(staging, statement, { ...error, segments: [] }));
  return errors.length === 0 ? { success: true, value } : { success: false, value, errors };

  /** The first second that the bounds allow. */
  function earliest(): number {
    return Math.max(
      ...[...staging.durations, ...asked.map(({ bound }) => bound)]
        .filter(({ to, least }) => to === open.moment && least !== -Infinity)
        .map(({ from, least }) => seconds[from]! + least),
    );
  }

  /** The time that the author wants for the distance, when one is stated. */
  function wantedTime(): AutoMovieKinematicsMeetingTime.IWanted | null {
    for (const { from, to, prefers } of staging.durations)
      if (to === open.moment && seconds[from] === leaves && prefers !== null && typeof prefers !== "number" && prefers.type === "reach")
        return { distance: prefers.distance, seconds: prefers.seconds, power: prefers.power };
    return null;
  }

  /** A point that the target carries, as a curve in the world. */
  function trackPoint({ frame, point }: ISide): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
    const time: IAutoMovieMotionInterval = { start: leaves, end: interval.end };
    if (time.start === time.end) return { success: true, value: standCurve("place", [met.at.x, met.at.y, met.at.z], time) };
    return fitCurve({
      kind: "place",
      seconds: secondsWithin(time, [...seconds, ...bendsOf(staging, pieces, bodiesOfFrame(frame))]),
      read: (at: number, side: AutoMovieCompilerSide) => {
        const read: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(timed, pieces, [frame], at, side);
        if (!read.success) return read;
        const { at: place, velocity }: IPoint = pointOf(read.value[0]!, point);
        return {
          success: true,
          value: { values: Float64Array.of(place.x, place.y, place.z), rates: Float64Array.of(velocity.x, velocity.y, velocity.z) },
        };
      },
      tolerance: fineTolerance(tolerance).distance,
      name: "The target of a contact",
      tell: (finding) => timed.passes.tell(placeFinding(staging, statement, finding)),
    });
  }
}

/** Where the second frame of a contact shall be in the first one, or `null` when it joins no two frames. */
function holdOfContact({ statement }: IAutoMovieResolvedStatement): AutoMovieResolvedNumbers<IAutoMovieDirections> | null {
  if (statement.type === "goal") return statement.aim.type === "frame" ? (statement.aim.hold ?? {}) : null;
  if (statement.type !== "relation" || statement.meet !== "frames") return null;
  return statement.hold ?? {};
}

/** A point that is rigid in a moving frame. */
function pointOf({ at, velocity }: IMoving, point: IAutoMovieVector3): IPoint {
  const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(at.rotation, point);
  return {
    at: AutoMovieGeometryVector3.add(at.position, arm),
    velocity: AutoMovieGeometryVector3.addScaled(
      velocity.linear,
      AutoMovieGeometryVector3.cross(velocity.angular, arm),
      AutoMovieGeometryMath.radians(1),
    ),
  };
}
