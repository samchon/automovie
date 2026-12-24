import { AutoMovieGeometryCubicPieceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { curveKnots } from "./curveKnots";
import { cutFrames } from "./cutFrames";
import { frameParts } from "./frameParts";
import { missingRelation } from "./missingRelation";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";
import { sourceOpen } from "./sourceOpen";

/** Places in (0, 1) and weights of the four points that integrate degree 7 exactly. */
const INNER: number = Math.sqrt(3 / 7 - (2 / 7) * Math.sqrt(6 / 5));
const OUTER: number = Math.sqrt(3 / 7 + (2 / 7) * Math.sqrt(6 / 5));
const GAUSS: readonly (readonly [number, number])[] = [
  [(1 - OUTER) / 2, (18 - Math.sqrt(30)) / 72],
  [(1 - INNER) / 2, (18 + Math.sqrt(30)) / 72],
  [(1 + INNER) / 2, (18 + Math.sqrt(30)) / 72],
  [(1 + OUTER) / 2, (18 - Math.sqrt(30)) / 72],
];

/**
 * The slip of a relation whose point of touch wanders over both surfaces.
 *
 * It is the integral of the speed with which both bodies pass each other at that point,
 * without its part along the normal. A surface that rolls has none. Nothing bounds that
 * speed between two readings, so the answer is one by samples.
 */
export function sourceTouch(
  context: IMeasureContext,
  relation: IAutoMovieStagedRelation,
  order: 0 | 1,
  unit: AutoMovieStagingUnit,
  interval: IAutoMovieMotionInterval,
  resolution: number,
  shortest: number,
): IMeasureSource {
  const { a, b, interval: { start: begun, end: ended } } = relation;
  if ([...frameParts(a), ...frameParts(b)].some((part) => part.type === "loose" || (part.type === "derived" && part.rule.type !== "offset")))
    return sourceOpen(unit, "the speed of a surface whose frame no single link carries");
  const curve: IAutoMovieStagedCurve = context.motion.curves[relation.point]!;
  const player = prepareFramePlayer(context, [a, b]);
  const cuts: readonly number[] = [
    ...new Set([begun, ended, ...curveKnots(curve, relation.interval), ...cutFrames(context.motion, a, b, { start: begun, end: Math.min(ended, interval.end) })]),
  ].sort((one, other) => one - other);

  const speedAt = (second: number, side: AutoMovieCompilerSide): number | IMeasureOpen => {
    const placed = player.place([a, b], second, side);
    if ("type" in placed) return placed;
    const values: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values);
    const point: IAutoMovieVector3 = { x: values[0]!, y: values[1]!, z: values[2]! };
    const { add, cross, dot, length, addScaled, scale, subtract } = AutoMovieGeometryVector3;
    const speed = ({ at, velocity }: AutoMovieKinematicsFrameReading.IPlaced): IAutoMovieVector3 =>
      velocity
        ? add(velocity.linear, cross(scale(velocity.angular, AutoMovieGeometryQuaternion.DEG2RAD), subtract(point, at.position)))
        : { x: 0, y: 0, z: 0 };
    const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(placed[0]!.at.rotation, { x: 0, y: 1, z: 0 });
    const passing: IAutoMovieVector3 = subtract(speed(placed[1]!), speed(placed[0]!));
    return length(addScaled(passing, normal, -dot(passing, normal)));
  };
  const integrate = (start: number, end: number): number | IMeasureOpen => {
    let sum: number = 0;
    for (const [share, weight] of GAUSS) {
      const speed: number | IMeasureOpen = speedAt(start + share * (end - start), "right");
      if (typeof speed !== "number") return speed;
      sum += weight * (end - start) * speed;
    }
    return sum;
  };
  const refine = (start: number, end: number, whole: number | IMeasureOpen): number | IMeasureOpen => {
    if (typeof whole !== "number") return whole;
    const middle: number = start + (end - start) / 2;
    const [one, other] = [integrate(start, middle), integrate(middle, end)];
    if (typeof one !== "number") return one;
    if (typeof other !== "number") return other;
    if (Math.abs(one + other - whole) <= (resolution / 4) * ((end - start) / (ended - begun)) || end - start <= shortest) return one + other;
    const [left, right] = [refine(start, middle, one), refine(middle, end, other)];
    return typeof left !== "number" ? left : typeof right !== "number" ? right : left + right;
  };
  const known: Map<number, number> = new Map([[begun, 0]]);
  const since = (second: number): number | IMeasureOpen => {
    const before: number | undefined = known.get(second);
    if (before !== undefined) return before;
    const from: number = Math.max(...[...known.keys()].filter((one) => one < second));
    let way: number = known.get(from)!;
    let last: number = from;
    for (const to of [...cuts.filter((cut) => cut > from && cut < second), second]) {
      const next: number | IMeasureOpen = refine(last, to, integrate(last, to));
      if (typeof next !== "number") return next;
      way += next;
      last = to;
    }
    known.set(second, way);
    return way;
  };
  const read = (second: number, side: AutoMovieCompilerSide): IMeasureRange | IMeasureOpen => {
    const value: number | IMeasureOpen =
      missingRelation(relation, second, side) ?? (order === 0 ? since(second) : speedAt(second, side));
    return typeof value === "number" ? rangeOf({ least: value, most: value, first: value, last: value }, "samples") : value;
  };
  return { unit, cuts, enclose: (start, end) => sampleMeasure(read, start, end, null), read };
}
