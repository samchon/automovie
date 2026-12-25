import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieStagingAttitudeKeyed,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IWayPart } from "./IWayPart";
import type { IWayPoint } from "./IWayPoint";
import { joinPoints } from "./joinPoints";
import { spreadKeys } from "./spreadKeys";
import { tellWay } from "./tellWay";
import { turnBetween } from "./turnBetween";

/**
 * Join keyed attitudes over the parameter of a way by a spline of their four numbers.
 *
 * A key lies at its own second where the parameter is the share of the time, and else at the
 * point that names the same moment. Keys at moments of no point are spread evenly between those
 * around them. A stated turning speed is met: the rate of the quaternion is half of its product
 * with it. Between two keys that state both, the way is the cubic of these numbers. Between two
 * that are half a turn apart it turns to the left, or else by the positive side of `+X` or `+Z`.
 *
 * @param start The attitude at the begin, for a first key that lies later.
 * @param findings Gets what the attitude does not meet, and what was assumed for it.
 */
export function keyTurns(
  { keys }: IAutoMovieStagingAttitudeKeyed,
  start: IAutoMovieQuaternion,
  { points, passes, keys: seconds, duration }: IMoments,
  findings: StagedFinding[],
): IAutoMovieStagedCurve {
  const list = ({ x, y, z, w }: IAutoMovieQuaternion): readonly number[] => [
    x,
    y,
    z,
    w,
  ];
  const name = (
    at: IAutoMovieInstantReference | undefined,
  ): string | undefined =>
    at &&
      JSON.stringify(Object.entries(at).filter(([, value]) => value !== undefined).sort((
      [a],
      [b],
    ) => (a < b ? -1 : 1)));
  const moments: readonly (string | undefined)[] = points.map((point) =>
    name(point.at),
  );
  const known: readonly (number | null)[] = keys.map((key, index) =>
    (seconds && duration !== null ? seconds[index]! / duration : (passes[moments.indexOf(name(key.at))] ?? null)));
  const at: readonly number[] = spreadKeys(known);
  const open: number = known.indexOf(null);
  if (open !== -1)
    findings.push(tellWay({
      kind: "missing", value: open, expected: duration === null ? "Keys at the moments of the places" : "The second of each key",
      reason: `Key ${open} of the attitude lies at a moment of no point, and nothing says where the way is then. Keys without a place are spread evenly between those around them.`,
      fix: "Add a point at this moment, or move the key to one.",
    }, ["course", "attitude", "keys", open], "warning"));
  const late: number = at.findIndex(
    (one, index) => index > 0 && one < at[index - 1]!,
  );
  if (late !== -1)
    findings.push(tellWay({
      kind: "conflict", value: duration === null ? at[late]! : at[late]! * duration, expected: "Keys in the order of their moments",
      reason: `Key ${late} of the attitude lies before the one in front of it. The keys are met in the order of their moments.`, fix: "Order the keys by their moments.",
    }, ["course", "attitude", "keys", late], "warning"));

  const way: IWayPoint[] = [];
  for (
    const index of
    keys.map((_, key) => key).sort((a, b) => at[a]! - at[b]! || a - b)
  ) {
    const key = keys[index]!;
    const place: number = at[index]!;
    if (way.length === 0 && place > 0)
      way.push({ at: 0, value: list(start), slope: null, bend: null, corner: false, round: 0 });
    const before: IWayPoint | undefined = way.at(-1);
    const outside: boolean = place < 0 || place > 1;
    if (outside || (before && place <= before.at)) {
      findings.push(tellWay({
        kind: "conflict", value: duration === null ? place : place * duration, expected: "Keys on the way, each at a moment of its own",
        reason: `Key ${index} of the attitude lies ${outside ? "outside the seconds of the way" : "at the moment of another one"}, so it is left out.`,
        fix: "Move the key to a moment of its own, from the first to the last of the way.",
      }, ["course", "attitude", "keys", index]));
      continue;
    }
    if (key.rate && duration === null)
      findings.push(tellWay({
        kind: "missing", value: index, expected: "A way whose seconds are known",
        reason: `Key ${index} of the attitude has a turning speed, and this way is laid by its length before it has any seconds. The speed follows from the keys around it.`,
        fix: "Leave the turning speed out, or state a course through points with moments.",
      }, ["course", "attitude", "keys", index, "rate"]));
    let side: number = before && before.value.reduce((sum, value, c) => sum + value * list(key.rotation)[c]!, 0) < 0
      ? -1
      : 1;
    const rated: boolean = key.rate !== undefined && duration !== null;
    if (
      before &&
      !rated &&
      !before.slope &&
      turnBetween(before.value, list(key.rotation)) >= 180 - EITHER_WAY
    ) {
      const [x, y, z, w]: readonly number[] = before.value;
      const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
        key.rotation,
        AutoMovieGeometryQuaternion.inverse({ x: x!, y: y!, z: z!, w: w! }),
      );
      side =
        [turn.y, turn.x, turn.z].find((one) => Math.abs(one) > NO_PART)! < 0 ? -1 : 1;
      findings.push(tellWay({
        kind: "missing", value: 180, expected: "Two attitudes less than half a turn apart",
        reason: `Key ${index} of the attitude is half a turn away from the one before it, so neither way round is shorter. The positive one is taken.`,
        fix: "State one more key between them, or the turning speeds.",
      }, ["course", "attitude", "keys", index], "warning"));
    }
    const slope: readonly number[] | null = rated
      ? list(AutoMovieGeometryQuaternion.multiply(
        { ...AutoMovieGeometryVector3.scale(key.rate!, AutoMovieGeometryMath.radians(duration!) / 2), w: 0 },
        key.rotation,
      )).map((value) => side * value)
      : null;
    way.push({
      at: place,
      value: list(key.rotation).map((one) => side * one),
      slope,
      bend: null,
      corner: false,
      round: 0,
    });
  }
  if (way.length === 0)
    way.push({ at: 0, value: list(start), slope: null, bend: null, corner: false, round: 0 });
  const last: IWayPoint = way.at(-1)!;
  if (last.at < 1) way.push({ ...last, at: 1, slope: null });
  const same = (a: readonly number[], b: readonly number[]): boolean => a.every(
    (value, c) => Math.abs(value - b[c]!) <= ONE_ATTITUDE,
  );
  const joined: IWayPart = way.length === 1
    ? {
        times: [0, 1],
        coefficients: last.value.flatMap((value) => [value, 0, 0, 0]),
      }
    : joinPoints(way, true, same);
  return {
    kind: "attitude",
    width: 4,
    times: Float64Array.from(joined.times),
    coefficients: Float64Array.from(joined.coefficients),
  };
}

/**
 * Degrees short of half a turn from which neither way round is the shorter one. It is far
 * above the rounding of two attitudes and far below a turn that anyone sees.
 */
const EITHER_WAY = 1e-6;

/** Part of an axis of length 1 below which it has none in a direction, by rounding. */
const NO_PART = 1e-6;

/** Difference between the numbers of two attitudes of length 1 up to which they are one. */
const ONE_ATTITUDE = 1e-12;

/** Where the moments of a way lie on its parameter. */
interface IMoments {
  /** The declared points. */
  readonly points: readonly { readonly at?: IAutoMovieInstantReference }[];

  /** The parameter of each of them. */
  readonly passes: readonly number[];

  /** The second of each key after the begin, or `null` when none is given. */
  readonly keys: Float64Array | null;

  /** Seconds of the whole way when its parameter is the share of the time, or `null`. */
  readonly duration: number | null;
}
