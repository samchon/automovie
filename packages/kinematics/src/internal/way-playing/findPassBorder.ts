import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieQuaternion,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAttitudeKeyed,
  IAutoMovieStagingCoursePoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import { isSameFrame } from "../frame-moving/isSameFrame";
import { relativeTo } from "../frame-moving/relativeTo";
import { layPoints } from "../path-laying/layPoints";
import { sameAxes } from "../staging-reading/sameAxes";
import { splitFrame } from "../staging-reading/splitFrame";
import type { IPassBorder } from "./IPassBorder";
import type { ITimedPass } from "./ITimedPass";

/**
 * Find what the point between two passes takes from its neighbours on both sides.
 *
 * Both passes are laid as one way in the axes of the first. Its outer ends go on as they come in, so
 * the rest of a path that ends there does not reach the point between.
 *
 * @returns `null` where both passes do not meet, or where the way rests between them.
 */
export function findPassBorder(
  before: ITimedPass,
  after: ITimedPass,
  tolerance: IAutoMovieResolvedStaging["staging"]["tolerance"],
): IPassBorder | null {
  const [one, other] = [splitFrame(before.way.in), splitFrame(after.way.in)];
  if (
    !sameAxes(one.root, other.root) ||
    !isSameFrame(before.way.frame, after.way.frame)
  )
    return null;
  const step: IAutoMovieRigidTransform = relativeTo(one.offset, other.offset);
  const { rotateVector, inverse, multiply } = AutoMovieGeometryQuaternion;
  const { distance, length, scale } = AutoMovieGeometryVector3;
  const place = AutoMovieGeometryRigidTransform.preparePoint(step);
  const turn = (vector: IAutoMovieVector3): IAutoMovieVector3 => rotateVector(
    step.rotation,
    vector,
  );
  const share = (vector: IAutoMovieVector3): IPassBorder.IShared =>
    ({ before: vector, after: rotateVector(inverse(step.rotation), vector) });

  const last: IPoint = before.course.points.at(-1)!;
  const { start } = after.way.course;
  if (
    last.corner ||
    after.first?.corner ||
    distance(last.place, place(start.at.position)) > tolerance.distance
  )
    return null;
  const leaves: IAutoMovieVector3 | null = after.first?.velocity ?? start.rate;
  if (last.velocity && leaves) return null;
  const velocity: IAutoMovieVector3 | undefined = last.velocity ??
    (leaves ? turn(leaves) : undefined);

  const points: readonly IPoint[] = [
    ...before.course.points.slice(0, -1),
    { ...last, ...(velocity ? { velocity } : {}) },
    ...after.course.points.map((point) =>
      ({ ...point, place: place(point.place), ...(point.velocity ? { velocity: turn(point.velocity) } : {}) })),
  ];
  const seconds: readonly number[] = [...before.points, ...after.points];
  const [end, near] = [points.at(-1)!, points.at(-2)!];
  const keys: readonly IKey[] = joinKeys(
    before,
    after,
    step.rotation,
    tolerance.angle,
  );
  const duration: number = after.to - before.from;
  const { place: way, attitude } = layPoints(
    {
      ...before.course,
      points: [
        ...points.slice(0, -1),
        { ...end, velocity: end.velocity ?? paceOf(near.place, end.place, seconds.at(-1)! - seconds.at(-2)!) },
      ],
      attitude: keys.length === 0 ? { type: "free" } : { type: "keyed", keys: keys.map((
        { key },
      ) => key) },
    },
    {
      ...before.way.course,
      start: {
        ...before.way.course.start,
        rate: before.way.course.start.rate ??
          paceOf(before.way.course.start.at.position, points[0]!.place, seconds[0]! - before.from),
      },
      seconds: Float64Array.from(seconds, (second) => second - before.from),
      keys: Float64Array.from(keys, ({ second }) => second - before.from),
      duration,
    },
    tolerance.distance,
    [],
  );

  const at: number = (before.to - before.from) / duration;
  const [, [vx, vy, vz]] = readAt(
    {
      kind: "place",
      width: 3,
      times: Float64Array.from(way.times),
      coefficients: Float64Array.from(way.coefficients),
    },
    at,
  );
  const goes: IAutoMovieVector3 = scale(
    { x: vx!, y: vy!, z: vz! },
    1 / duration,
  );
  const rest: boolean = length(goes) === 0;
  if (attitude === null)
    return rest ? null : { velocity: share(goes), rate: null };
  // The rate of a quaternion is half of its product with the turning speed.
  const [[x, y, z, w], [ax, ay, az, aw]] = readAt(attitude, at);
  const turning: IAutoMovieQuaternion =
    multiply(
      { x: ax!, y: ay!, z: az!, w: aw! },
      inverse({ x: x!, y: y!, z: z!, w: w! }),
    );
  return {
    velocity: rest ? null : share(goes),
    rate: share(scale(turning, 2 * AutoMovieGeometryMath.degrees(1) / duration)),
  };
}

type IPoint = AutoMovieResolvedNumbers<IAutoMovieStagingCoursePoints.IPoint>;

/** A key of the attitude in the axes of the first pass. */
interface IKey {
  readonly second: number;
  readonly key: AutoMovieResolvedNumbers<IAutoMovieStagingAttitudeKeyed>["keys"][number];
}

/** List the keys of both passes as one attitude, none where they do not share the key between them. */
function joinKeys(
  before: ITimedPass,
  after: ITimedPass,
  step: IAutoMovieQuaternion,
  tolerance: number,
): readonly IKey[] {
  const [a, b] = [before.course.attitude, after.course.attitude];
  if (
    a.type !== "keyed" ||
    b.type !== "keyed" ||
    before.keys.at(-1) !== before.to ||
    after.keys[0] !== after.from
  )
    return [];
  const { multiply, inverse, rotateVector } = AutoMovieGeometryQuaternion;
  const { length, scale } = AutoMovieGeometryVector3;
  /** The turn from one key to another one, degrees. */
  const turnOf = (from: IKey, to: IKey): IAutoMovieVector3 => scale(
    AutoMovieGeometryRotationOperations.rotationVectorLog(
      multiply(to.key.rotation, inverse(from.key.rotation)),
    ),
    AutoMovieGeometryMath.degrees(1),
  );
  const own: readonly IKey[] = a.keys.map((key, index) => ({
    key,
    second: before.keys[index]!,
  }));
  const others: readonly IKey[] = b.keys.map((key, index) => ({
    second: after.keys[index]!,
    key: {
      ...key,
      rotation: multiply(step, key.rotation),
      ...(key.rate ? { rate: rotateVector(step, key.rate) } : {}),
    },
  }));
  const [last, first] = [own.at(-1)!, others[0]!];
  if (
    own.length < 2 ||
    others.length < 2 ||
    length(turnOf(last, first)) > tolerance ||
    (last.key.rate &&
    first.key.rate)
  )
    return [];
  const rated = (one: IKey, rate: IAutoMovieVector3 | undefined): IKey => (rate
    ? { ...one, key: { ...one.key, rate } }
    : one);
  const along = (from: IKey, to: IKey): IAutoMovieVector3 | undefined =>
    to.second > from.second
      ? scale(turnOf(from, to), 1 / (to.second - from.second))
      : undefined;
  return [
    rated(own[0]!, own[0]!.key.rate ?? along(own[0]!, own[1]!)),
    ...own.slice(1, -1),
    rated(last, last.key.rate ?? first.key.rate),
    ...others.slice(1, -1),
    rated(
      others.at(-1)!,
      others.at(-1)!.key.rate ?? along(others.at(-2)!, others.at(-1)!),
    ),
  ];
}

/** The even velocity from one place to another one. Two places at one second have none. */
function paceOf(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  seconds: number,
): IAutoMovieVector3 {
  const { scale, subtract } = AutoMovieGeometryVector3;
  return scale(subtract(to, from), seconds > 0 ? 1 / seconds : 0);
}

/** The numbers of a curve and their slopes at a parameter within it. */
function readAt(
  curve: IAutoMovieStagedCurve,
  at: number,
): readonly [values: Float64Array, slopes: Float64Array] {
  const [values, slopes] = [
    new Float64Array(curve.width),
    new Float64Array(curve.width),
  ];
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(
    curve,
    at,
    "left",
    values,
    slopes,
    0,
  );
  return [values, slopes];
}
