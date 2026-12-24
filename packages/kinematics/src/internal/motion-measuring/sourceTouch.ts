import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieStagedRelation,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { meetRound } from "../surface-touch/meetRound";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import { curveKnots } from "./curveKnots";
import { cutFrames } from "./cutFrames";
import { frameParts } from "./frameParts";
import { missingRelation } from "./missingRelation";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { seeRound } from "./seeRound";
import { sourceOpen } from "./sourceOpen";
import { sourceWay } from "./sourceWay";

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
  if (
    [...frameParts(a), ...frameParts(b)].some((part) => part.type === "loose" || (part.type === "derived" && part.rule.type !== "offset"))
  )
    return sourceOpen(unit, "the speed of a surface whose frame no single link carries");
  const curve: IAutoMovieStagedCurve = context.motion.curves[relation.point]!;
  const player = prepareFramePlayer(context, [a, b]);
  // A round first side turns, and then the normal is that of the second one.
  const pair = seeRound(context, a, b);
  const plane: 0 | 1 = pair !== null && !("type" in pair) && pair.first ? 1 : 0;

  const speedAt = (
    second: number,
    side: AutoMovieCompilerSide,
  ): number | IMeasureOpen => {
    const placed = player.place([a, b], second, side);
    if ("type" in placed) return placed;
    const values: Float64Array = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(
      curve,
      second,
      side,
      values,
    );
    const point: IAutoMovieVector3 = {
      x: values[0]!,
      y: values[1]!,
      z: values[2]!,
    };
    const { add, cross, dot, length, addScaled, scale, subtract } = AutoMovieGeometryVector3;
    const speed = (
      { at, velocity }: AutoMovieKinematicsFrameReading.IPlaced,
    ): IAutoMovieVector3 =>
      velocity
        ? add(
            velocity.linear,
            cross(
              scale(velocity.angular, AutoMovieGeometryQuaternion.DEG2RAD),
              subtract(point, at.position),
            ),
          )
        : { x: 0, y: 0, z: 0 };
    const under: IAutoMovieRigidTransform = placed[plane]!.at;
    const up: IAutoMovieVector3 = pair === null || "type" in pair || pair.touch === null
      ? { x: 0, y: 1, z: 0 }
      : meetRound(pair.touch, pair.surface, AutoMovieGeometryRigidTransform.prepareRelative(under)(placed[1 - plane]!.at)).up;
    const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      under.rotation,
      up,
    );
    const passing: IAutoMovieVector3 = subtract(
      speed(placed[1]!),
      speed(placed[0]!),
    );
    return length(addScaled(passing, normal, -dot(passing, normal)));
  };
  return sourceWay({
    speed: speedAt,
    absent: (second, side) => missingRelation(relation, second, side),
    order,
    unit,
    begun,
    ended,
    resolution,
    shortest,
    edges: [
      ...curveKnots(curve, relation.interval),
      ...cutFrames(context.motion, a, b, { start: begun, end: Math.min(ended, interval.end) }),
    ],
  });
}
