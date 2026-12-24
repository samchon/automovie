import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAttitudeKeyed,
  IAutoMovieStagingCoursePoints,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IWayPart } from "./IWayPart";
import type { IWayPoint } from "./IWayPoint";
import { joinPoints } from "./joinPoints";
import { refuseWay } from "./refuseWay";
import { turnBetween } from "./turnBetween";

const PRODUCER = "AutoMovieKinematicsPathLaying.lay";

/**
 * Join keyed attitudes over the shares of the time by a spline of their four numbers.
 *
 * A stated turning speed is met: the rate of the quaternion is half of its product with it.
 * Between two keys that state both, the way is the cubic of these numbers. A key takes the
 * second of the point that names the same moment.
 *
 * @param shares Share of the time at the begin of the way and at each point, or at each
 *   point alone when the first one is the begin.
 */
export function keyTurns(
  { keys }: IAutoMovieStagingAttitudeKeyed,
  { points }: IAutoMovieStagingCoursePoints,
  start: IAutoMovieQuaternion,
  seconds: Float64Array | null,
  shares: readonly number[],
  entered: boolean,
  duration: number,
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  if (!seconds)
    return refuseWay(PRODUCER, {
      kind: "missing",
      value: keys.length,
      expected: "A moment for each point",
      reason: "The attitude is keyed at moments, and the points of the way state none.",
      fix: "State the moment of each point.",
    }, ["attitude"]);
  const list = ({ x, y, z, w }: IAutoMovieQuaternion): readonly number[] => [x, y, z, w];
  const name = (at: IAutoMovieInstantReference | undefined): string | undefined =>
    at && JSON.stringify(Object.entries(at).filter(([, value]) => value !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)));
  const moments: readonly (string | undefined)[] = points.map((point) => name(point.at));
  const way: IWayPoint[] = [];
  for (const [index, key] of keys.entries()) {
    const point: number = moments.indexOf(name(key.at));
    if (point === -1)
      return refuseWay(PRODUCER, {
        kind: "unsupported",
        value: index,
        expected: "Keys at the moments of the points",
        reason: `Key ${index} of the attitude lies at a moment of no point, and only the seconds of the points are known here.`,
        fix: "Add a point at this moment, or move the key to one.",
      }, ["attitude", "keys", index]);
    const at: number = shares[entered ? point : point + 1]!;
    if (index === 0 && at > 0) way.push({ at: 0, value: list(start), slope: null, bend: null, corner: false });
    const before: IWayPoint | undefined = way.at(-1);
    if (before && at <= before.at)
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: seconds[point]!,
        expected: "Keys in the order of their moments",
        reason: `Key ${index} of the attitude does not follow the one before it.`,
        fix: "Order the keys by their moments.",
      }, ["attitude", "keys", index]);
    const side: number = before && before.value.reduce((sum, value, c) => sum + value * list(key.rotation)[c]!, 0) < 0 ? -1 : 1;
    const rate: readonly number[] | null = key.rate
      ? list(AutoMovieGeometryQuaternion.multiply(
        { ...AutoMovieGeometryVector3.scale(key.rate, AutoMovieGeometryMath.radians(duration) / 2), w: 0 },
        key.rotation,
      )).map((value) => side * value)
      : null;
    const value: readonly number[] = list(key.rotation).map((one) => side * one);
    if (before && !rate && !before.slope && turnBetween(before.value, value) >= 180 - 1e-6)
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: 180,
        expected: "Two attitudes less than half a turn apart",
        reason: `Key ${index} of the attitude is half a turn away from the one before it, so neither way round is shorter.`,
        fix: "State one more key between them, or the turning speeds.",
      }, ["attitude", "keys", index]);
    way.push({ at, value, slope: rate, bend: null, corner: false });
  }
  const last: IWayPoint = way.at(-1)!;
  if (last.at < 1) way.push({ ...last, at: 1, slope: null });
  const same = (a: readonly number[], b: readonly number[]): boolean => a.every((value, c) => Math.abs(value - b[c]!) <= 1e-12);
  const joined: IWayPart = way.length === 1
    ? { times: [0, 1], coefficients: last.value.flatMap((value) => [value, 0, 0, 0]) }
    : joinPoints(way, true, same);
  return {
    success: true,
    value: { kind: "attitude", width: 4, times: Float64Array.from(joined.times), coefficients: Float64Array.from(joined.coefficients) },
  };
}
